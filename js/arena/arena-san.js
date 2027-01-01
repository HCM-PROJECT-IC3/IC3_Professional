/* ============================================================
   js/arena/arena-san.js — Sân trường đi lại được, Tủ đồ, câu "Bạn đố em", và sân trường trên màn chiếu của phòng cả lớp.
   Nạp SAU arena.js và arena-viet.js, TRƯỚC arena-room.js. Dữ liệu ở hồ sơ biệt danh trên máy em, 0 mạng, 0 Firebase.
     EduArenaBan.em()                  bộ đồ của em (chuỗi ngắn)
     EduArenaBan.openTu()              mở Tủ đồ
     EduArenaSan.roomYard(list)        HTML các bạn đứng trong sân (sảnh phòng, màn chiếu)
   Đồ họa 3D (js/arena/san3d, nạp khi cần): máy có WebGL thật thì sân trường dựng bằng 3D, các nút và nhãn ở file này đặt lên đúng chỗ;
   máy yếu hoặc không có WebGL thì dùng tranh vẽ (arena-san-art.js). ?3d=1 / ?3d=0 để ép.
   Phòng chức năng mở dần theo số trận (EduArenaBanCore.PHONG); nhiệm vụ dẫn em tới đúng phòng, vào nhầm thì thầy cô giải thích.
   Sân sống động (28/12/2026): các bạn luôn có việc, không ai ngồi hay đứng yên một chỗ; đời sống, trò dân gian và chuyện của Mia ở
   arena-doi-song.js. Không xao nhãng: việc học vẫn là MỘT dòng "Việc của em", chuyện của Mia mỗi ngày nhiều nhất hai chuyện,
   đố vui tối đa 5 câu có xu mỗi ngày.
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.EduArena && global.EduArena.api;
  const B = global.EduArenaBan, BC = global.EduArenaBanCore, ART = global.EduArenaSanArt, C = global.EduArenaCore;
  /* G5: chuỗi nhiệm vụ kể chuyện, việc phụ, lịch thầy cô theo buổi (data/nhiem-vu, js/arena/arena-nv-core.js). Tệp tĩnh, tải một lần, 0 Firebase. */
  /* G5 + chương 2: các chương nhiệm vụ trong data/nhiem-vu/ (tệp tĩnh, tải một lần, 0 Firebase). nvd() ghép các chương đang mở theo hồ sơ (EduArenaNvCore.gop). */
  const NV = global.EduArenaNvCore, CHUONG = ['chuong-1', 'chuong-2']; let NVDS = [];
  const nvd = () => (NVDS[0] ? NV.gop(NVDS, A.profile()) : null);
  if (NV && global.fetch) Promise.all(CHUONG.map((c) => global.fetch('data/nhiem-vu/' + c + '.json').then((r) => (r.ok ? r.json() : null)).catch(() => null))).then((ds) => { const ok = []; for (const d of ds) { if (!d || NV.kiem(d).length) break; ok.push(d); } NVDS = ok; }); /* chương lỗi thì dừng ở chương trước nó */
  if (!A || !B || !BC || !ART) return;
  const $ = (id) => document.getElementById(id);
  const esc = A.esc;
  const reduced = () => { try { return global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const myLook = () => BC.lookOf(A.profile(), A.nickName());
  B.em = () => BC.pack(myLook());

  // ============================================================
  // SÂN TRƯỜNG
  // ============================================================
  const W = 1280, H = 430, Y0 = 306, Y1 = 416; // khung tranh, vạch đất trên và dưới
  // Đi mượt: tốc độ tối đa (đơn vị tranh/giây), gia tốc khi bắt đầu đi và hãm khi dừng (đơn vị/giây²), độ dài một nhịp bước
  const VMAX = 300, VCHAY = 480, TANG = 2600, HAM = 1900, BUOC = 23;
  // Camera góc nhìn thứ ba: phóng quanh em (máy tính / điện thoại), em đứng thấp trong khung để còn thấy mái ngói, ngọn cây, bầu trời
  const ZOOM_PC = 1.2, ZOOM_DT = 1, MAT = .9;
  // Lớp xa (trời, làng) trôi chậm hơn sân, lớp cận (cành lá sát mắt) trôi nhanh hơn: đi ngang là thấy chiều sâu
  const TROI_XA = .78, TROI_CAN = 1.4, TROI_TRUOC = 1.65;
  let banMo = false; // đang mở Bản đồ (toàn cảnh)
  const PH = ART.PHONG, P = BC.PHONG, TQ = global.EduArenaTq; // TQ: tham quan phòng 3D (không có file đó thì vào phòng như cũ)
  const phongCho = (id) => { const x = PH[id].x; return { id, phong: id, x: x + 37, y: Y0, hop: [x - 106, 148, 212, 114], cua: [x + 10, 196, 54, 66], den: [x + 37, 230], chu: P[id].ten }; }; // "Đến đây" ngay trên cửa (camera phóng to vẫn thấy)
  // Chỗ bấm được: hop = vùng bấm (tranh), cua = phần sáng lên khi là nơi cần đến, den = chân dấu "Đến đây", (x, y) = chỗ em đứng
  const KHU = {
    san: { ten: 'Sân trường', vao: [640, 356], cho: ['lop', 'tin', 'tv', 'tt'].map(phongCho).concat([
      { id: 'bt', phong: 'bt', x: 548, y: 312, hop: [498, 186, 100, 114], cua: [502, 204, 92, 62], den: [548, 186], chu: 'Bảng tin' },
      { id: 'cau', x: 1000, y: 366, hop: [936, 330, 128, 46], cua: [940, 340, 120, 30], den: [1000, 326], chu: 'Sân cầu lông', nhan: 'Đấu cầu lông', di: () => moCau() },
      { id: 'ro', x: 1186, y: 378, hop: [1140, 326, 92, 60], cua: [1144, 366, 84, 26], den: [1190, 336], chu: 'Sân bóng rổ', nhan: 'Ném bóng rổ', di: () => moTT('ro') },
      { id: 'day', x: 304, y: 384, hop: [262, 340, 84, 50], cua: [264, 372, 80, 24], den: [304, 344], chu: 'Nhảy dây', nhan: 'Nhảy dây', di: () => moTT('day') },
      { id: 'sut', x: 150, y: 382, hop: [100, 320, 104, 62], cua: [102, 352, 100, 26], den: [150, 324], chu: 'Sân bóng', nhan: 'Sút phạt đền', di: () => moTT('sut') },
      { id: 'chay', x: 858, y: 410, hop: [808, 334, 100, 76], cua: [812, 372, 92, 30], den: [858, 338], chu: 'Đường chạy', nhan: 'Chạy vượt rào', di: () => moTT('chay') },
      { id: 'tu', x: 803, y: Y0, hop: [781, 184, 44, 92], cua: [787, 210, 32, 64], den: [803, 194], chu: 'Phòng thay đồ', nhan: 'Phòng thay đồ', nhanY: 30, /* nhãn hạ thấp: không che câu Hậu học văn */ di: () => openTu() },
      { id: 'oaq', x: 470, y: 388, hop: [386, 384, 104, 40], cua: [424, 392, 66, 22], den: [438, 384], chu: 'Ô ăn quan, trò chơi dân gian', nhan: 'Chơi ô ăn quan', di: () => { if (DS) DS.moOaq(); } },
      { id: 'toanha', x: 640, y: Y0, hop: [590, 180, 100, 116], cua: [606, 196, 68, 92], den: [640, 184], chu: 'Toà nhà học 4 tầng: lớp học, phòng chức năng, nhà ăn, căng tin, nhà thể thao', nhan: 'Vào Toà nhà 4 tầng', nhanY: 34, di: () => moToaNha() },
      { id: 'ra', x: 640, y: Y1, bx: 548, sat: -1, nhan: 'Ra cổng', chu: 'Ra cổng trường', di: () => sang('cong') },
    ]), ai: [
      { id: 'cn', lon: 'chunhiem', ten: 'Cô chủ nhiệm', x: 62, y: 330, phong: 'lop', noi: 'Thầy cô chiếu mã phòng lên bảng thì em vào Lớp học, nhập họ tên và mã 6 ký tự là vào cùng cả lớp. Mã không có số 0, 1 và chữ O, I, L nên em đừng lo nhầm.' },
      { id: 'thay', lon: 'tin', ten: 'Thầy Tin học', x: 470, y: 314, trai: 1, phong: 'tin', noi: 'Phòng Tin học để luyện câu hỏi theo từng bài. Mỗi câu đúng em được xu để mua đồ. Vào phòng máy nhớ để dép ngoài hiên.' },
      { id: 'tpt', lon: 'tpt', ten: 'Cô Tổng phụ trách', x: 716, y: 332, trai: 1, giao: 1, phong: 'bt' },
      { id: 'tt1', lon: 'thuthu', ten: 'Cô thủ thư', x: 862, y: 318, phong: 'tv', noi: 'Câu nào em làm sai, cô giữ lại trong Sổ tay câu sai. Ôn lại hai, ba lần là em nhớ.' },
      { id: 'tt2', lon: 'tt', ten: 'Thầy Phòng Truyền thống', x: 1234, y: 332, trai: 1, phong: 'tt', noi: 'Hành trình IC3 đi qua 7 vùng đất. Mỗi chặng là một trận ngắn, qua chặng thì đi tiếp.' },
      { id: 'lan', ten: 'Lan', x: 424, y: 402, ve: { toc: 'bim', da: 'b', ao: 'dongphuc' }, song: 1, do: 1, noi: 'Bạn chơi ô ăn quan với mình không? Hay mình đố bạn một câu trong bài đang học, đúng được xu.' },
      { id: 'minh', ten: 'Minh', x: 212, y: 388, ve: { toc: 'ngan', da: 'c', ao: 'dongphuc', tay: 'sach' }, cap: 1, song: 1, noi: 'Mình vừa ở Thư viện ra. Câu sai ôn lại là lần sau làm đúng.' },
      { id: 'nam', ten: 'Nam', x: 924, y: 386, ve: { toc: 'dinh', da: 'c', ao: 'theduc', dau: 'bang' }, song: 1, cau: 1, noi: 'Đấu cầu lông với bọn mình không? Trả lời đúng câu hỏi thì bạn được giao cầu.' },
      { id: 'bong', ten: 'Bống', x: 1106, y: 396, ve: { toc: 'duoi', da: 'a', ao: 'congnghe', dau: 'lencn' }, trai: 1, song: 1, tt: 'ro', noi: 'Phòng nào có dấu Đến đây là phòng bạn cần vào đó. Rảnh thì ra ném bóng rổ với mình.' },
      { id: 'vy', ten: 'Vy', x: 342, y: 374, ve: { toc: 'bob', da: 'b', ao: 'truot' }, trai: 1, song: 1, tt: 'day', noi: 'Bọn mình đang thiếu người nhảy dây. Trả lời đúng câu hỏi thì mình quay chậm cho bạn dễ nhảy.' },
      { id: 'ti', ten: 'Tí', x: 200, y: 366, ve: { toc: 'dinh', da: 'c', ao: 'khoac', dau: 'luoi' }, trai: 1, song: 1, tt: 'sut', noi: 'Sân bóng mini ở góc này. Đá phạt đền với mình một trận không? Trả lời đúng thì tâm ngắm vững hơn.' },
      { id: 'hoa', ten: 'Hoa', x: 906, y: 334, ve: { toc: 'bim', da: 'a', ao: 'theduc', dau: 'hoa' }, song: 1, tt: 'chay', noi: 'Đường chạy có hai làn rào thấp. Bọn mình sắp chạy vượt rào, bạn chạy cùng nhé.' },
      { id: 'quet', lon: 'laocong', ten: 'Cô lao công', x: 40, y: 408, song: 1, noi: 'Lá rụng cả sân, sáng nào cô cũng quét một lượt. Ăn quà xong em bỏ vỏ vào thùng rác giúp cô nhé.' },
      { id: 'khang', ten: 'Khang', x: 540, y: 396, ve: { toc: 'xoan', da: 'c', ao: 'thamhiem' }, trai: 1, song: 1, noi: 'Lò cò phải đứng một chân, không được chạm vạch. Mình tập cả tuần mới đi hết các ô đấy.' },
      { id: 'thu', ten: 'Thư', x: 960, y: 350, ve: { toc: 'tien', da: 'a', ao: 'giaolinh', mat: 'kinh', tay: 'sach' }, song: 1, noi: 'Mình đang tìm truyện dân gian để kể cho em mình nghe. Bạn thích Thánh Gióng hay Tấm Cám?' },
      { id: 'mia', ten: 'Mia', x: 690, y: 396, ve: { toc: 'duoi', da: 'a', ao: 'khoac' }, trai: 1, song: 1, get noi() { return DS ? DS.loiMia() : 'Xin chào. Mình là Mia.'; } },
    ], phu: [ // người trong cảnh, không bấm được: hai bạn ngó vào lớp
      { id: 'ngo1', x: 98, y: 266, ve: { toc: 'dai', da: 'a', ao: 'vay' }, lung: 1 }, { id: 'ngo2', x: 122, y: 267, ve: { toc: 'ngan', da: 'c', ao: 'dongphuc' }, lung: 1, cap: 1 }, /* id: để Tham quan trường gọi động tác giơ tay */
    ] },
    cong: { ten: 'Cổng trường', vao: [640, 356], cho: [
      { id: 'xe', x: 176, y: Y0, hop: [114, 126, 132, 142], cua: [130, 180, 92, 60], den: [176, 156], chu: 'Xe buýt tham quan', nhan: 'Đổi cảnh đấu', di: () => { const b = $('arCanhBtn'); if (b) b.click(); } },
      { id: 'vao', x: 640, y: Y0, hop: [528, 100, 224, 166], cua: [532, 146, 216, 116], den: [640, 200], chu: 'Vào sân trường', di: () => sang('san') },
      { id: 'hop', x: 1004, y: Y0, hop: [912, 110, 184, 156], cua: [916, 180, 176, 84], den: [1004, 110], chu: 'Căn-tin: mở hộp Linh vật', nhan: 'Mở hộp Linh vật', di: () => $('arOpenPacks').click() },
    ], ai: [
      { id: 'bv', lon: 'baove', ten: 'Bác bảo vệ', x: 800, y: 320, giao: 1, noi: 'Chào cháu. Các phòng học ở trong sân, cháu bấm vào cổng để vào.' },
      { id: 'bm', lon: 'banhmi', ten: 'Cô bán bánh mì', x: 292, y: 318, do: 1, noi: 'Bánh mì nóng đây. Đợi cô nướng bánh, cô đố em một câu nhé. Đúng được xu.' },
      { id: 'ct', lon: 'cantin', ten: 'Cô căn-tin', x: 1124, y: 320, noi: `Căn-tin có hộp Linh vật, mỗi hộp ${(C && C.PACK_PRICE) || 100} xu. Xu có được khi em trả lời đúng.` },
      { id: 'ti', ten: 'Tí', x: 462, y: 350, ve: { toc: 'dinh', da: 'c', ao: 'dongphuc' }, cap: 1, trai: 1, song: 1, noi: 'Muốn thay đồ thì vào Phòng thay đồ trong sân, cạnh Thư viện. Còn xe buýt tham quan ở đây, lên xe là chọn cảnh cho trận đấu.' },
      { id: 'hoa', ten: 'Hoa', x: 930, y: 354, ve: { toc: 'bim', da: 'a', ao: 'vay' }, cap: 1, song: 1, noi: 'Lần đầu vào trường à? Bấm vào cổng để vào sân, các phòng học và sân chơi ở trong đó.' },
      { id: 'ong', lon: 'ongba', ten: 'Ông Tư', x: 54, y: 392, noi: '' },
      { id: 'khoa', ten: 'Khoa', x: 250, y: 398, ve: { toc: 'kiem', da: 'b', ao: 'dongphuc', tay: 'bmi' }, trai: 1, song: 1, noi: 'Bánh mì của cô ngon lắm. Mình mua thêm một ổ cho em mình, chiều mang về.' },
      { id: 'thao', ten: 'Thảo', x: 700, y: 352, ve: { toc: 'tien', da: 'b', ao: 'vay' }, cap: 1, song: 1, noi: 'Sáng nào mình cũng chào bác bảo vệ trước khi vào lớp. Bác nhớ tên cả trường luôn.' },
      { id: 'mia', ten: 'Mia', x: 600, y: 396, ve: { toc: 'duoi', da: 'a', ao: 'khoac' }, song: 1, get noi() { return DS ? DS.loiMia() : 'Xin chào. Mình là Mia.'; } },
    ], phu: [ // phụ huynh đưa con đi học
      { x: 1176, y: 326, lon: 'phuhuynh', trai: 1 },
    ] },
  };
  let DS = null; // đời sống sân trường (arena-doi-song.js), dựng khi vẽ sân lần đầu
  let S = null; // { khu, x, y, dich, raf, sc, cw, lech, tx }
  // Mùa, buổi, thời tiết, dịp lễ (js/season-core.js; ?canh=thu,toi,mua để xem trước). Không có file đó thì tranh như cũ.
  /** Mùa, buổi, trời của lúc này; sk: sự kiện đang vào dịp (sân 3D trang trí theo). */
  const canhNay = () => {
    const E = global.EduSeason, c = E ? E.tuUrl(location.search) : null;
    if (c && !c.sk && !/[?&]canh=/.test(location.search)) { const L = E.lich(E.ngayTuUrl(location.search) || undefined); if (L.nay) c.sk = L.nay.id; }
    return c;
  };
  /** Dịp lễ đang tới (id, tên ngắn) cho nhãn "Hợp dịp" trong Phòng thay đồ; không có season-core.js thì không gắn. */
  const dipNay = () => { const c = canhNay(), E = global.EduSeason; if (!c || !c.sk || !E) return null; const L = E.lich(E.ngayTuUrl(location.search) || undefined), t = (L && L.nay && L.nay.id === c.sk ? L.nay.ten : '') || ({ giangsinh: 'Giáng sinh', trungthu: 'Trung thu', tet: 'Tết' })[c.sk] || 'lễ'; return { id: c.sk, ten: t.replace(/\s+\d+\/\d+$/, '') }; };
  // Bác bảo vệ chào theo buổi và thời tiết
  const bv = KHU.cong.ai.find((a) => a.id === 'bv');
  Object.defineProperty(bv, 'noi', { get() { const c = canhNay(); return (c ? global.EduSeason.loiChao(c).replace(/\bem\b/g, 'cháu') + ' ' : 'Chào cháu. ') + 'Các phòng học ở trong sân, cháu bấm vào cổng để vào.'; } });
  // Ông ở quán trà đá: mỗi lần hỏi kể một câu tục ngữ về việc học (đổi câu theo lượt, 0 mạng)
  const TUC_NGU = ['Học thầy không tày học bạn. Bạn giỏi câu nào thì hỏi bạn câu đó.', 'Có công mài sắt, có ngày nên kim. Mỗi ngày đúng thêm vài câu là giỏi lên.', 'Học ăn, học nói, học gói, học mở. Cái gì cũng phải học từ từ.',
    'Một chữ cũng là thầy, nửa chữ cũng là thầy. Gặp thầy cô nhớ chào nhé.', 'Đi một ngày đàng, học một sàng khôn. Ra cổng lên xe buýt đi tham quan cũng là học.', 'Muốn biết phải hỏi, muốn giỏi phải học. Câu nào sai thì làm lại.'];
  let ongKe = new Date().getDate();
  Object.defineProperty(KHU.cong.ai.find((a) => a.id === 'ong'), 'noi', { get() { ongKe += 1; return `Ông kể cháu nghe: ${TUC_NGU[ongKe % TUC_NGU.length]}`; } });
  const box = $('arSan');

  // ══ ĐỒ HỌA 3D ══ tt3: 'khong' (tranh vẽ) | 'tai' (đang tải) | 'co'. Trạng thái trò chơi giữ nguyên toạ độ 1280 × 430 ở cả hai cách vẽ.
  const TEP3 = ['js/vendor/three-san.min.js'].concat(['mat-bang', 'nen', 'khi', 'dau', 'nguoi', 'cay', 'canh', 'may'].map((x) => `js/arena/san3d/s3-${x}.js`));
  const KHOA3 = 'arena_san_3d', nho3 = (v) => { try { if (v === undefined) return localStorage.getItem(KHOA3); localStorage.setItem(KHOA3, v); } catch (e) { /* máy chặn lưu: thôi */ } return null; };
  /** Máy có WebGL 2 chạy bằng card hình thật (vẽ bằng CPU thì giật). */
  const coGpu = (() => {
    let kq = null;
    return () => {
      if (kq !== null) return kq;
      try {
        const g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info'), ten = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : '', bo = g && g.getExtension('WEBGL_lose_context');
        if (bo) bo.loseContext();
        kq = !!g && !/swiftshader|llvmpipe|software|basic render/i.test(ten) && !(navigator.deviceMemory && navigator.deviceMemory < 3);
      } catch (e) { kq = false; }
      return kq;
    };
  })();
  let tt3 = (() => { const q = /[?&]3d=([01])/.exec(location.search); return (q ? q[1] === '1' : nho3() !== '0' && coGpu()) && global.EduLazyLoad ? 'cho' : 'khong'; })(), M3 = null;
  const ba = () => tt3 !== 'khong', M3C = () => (tt3 === 'co' && M3 && M3.C && S && S.ba ? M3 : null);
  /** Mặt bằng trường (js/arena/san3d/s3-mat-bang.js): chỉ dùng ở sân trong, cảnh 3D. Tranh vẽ giữ dải sân y Y0..Y1 như cũ. */
  const MB = () => (M3C() && S.khu === 'san' && global.EduMatBang ? global.EduMatBang : null);
  /** 3D: em đứng được ở điểm (x, y) của tranh không: sân, bậc, hiên, cửa và lối đi của phòng đang mở. */
  const dung3 = (x, y) => { const E = global.EduSan3D; return MB().diDuoc(E.X(x), E.Z(y), S.mo); };
  /** 3D: bước từ chỗ cũ (ox, oy) tới (nx, ny); vướng tường thì trượt dọc tường, không đi xuyên. */
  const buoc3 = (ox, oy, nx, ny) => (dung3(nx, ny) ? [nx, ny] : dung3(nx, oy) ? [nx, oy] : dung3(ox, ny) ? [ox, ny] : [ox, oy]);
  /** 3D: đường từ chỗ em tới (x, y) của tranh, vòng qua cửa, tránh tường, bàn ghế, bồn cây; null: không phải sân 3D hoặc không có đường. */
  const duong3 = (x, y) => { const M = MB(), E = global.EduSan3D, ds = M && !S.quaCong && M.timDuong(E.X(S.x), E.Z(S.y), E.X(x), E.Z(y), S.mo, M3.C.D.can); return ds && ds.length ? ds.map(([a, b]) => M.veNg(a, b)) : null; };
  /** 3D: em lỡ đứng trong tường hoặc trong đồ vật thì đưa ra chỗ trống sát nhất. */
  const raCho3 = () => { const M = MB(), E = global.EduSan3D; if (!M || S.quaCong || dung3(S.x, S.y)) return; const c = M.choTrong(E.X(S.x), E.Z(S.y), S.mo, null, 3); if (c) { const g = M.veNg(c[0], c[1]); S.x = g[0]; S.y = g[1]; } };
  const buocLach = (ox, oy, nx, ny) => (MB() ? buoc3(ox, oy, nx, ny) : [ghim(nx, 24, W - 24), ghim(ny, Y0, Y1)]);
  /** Báo trước cho trình duyệt tải song song các tệp 3D (vẫn chạy đúng thứ tự). Trước đây 10 tệp nối đuôi nhau rồi ảnh mới bắt đầu tải: mạng thường mất thêm 3 tới 4 giây. */
  const ANH_SAN = ['san', 'go', 'tuong', 'co', 'nhua', 'vo', 'ngoi', 'hien'].flatMap((x) => [x, x + '-n']);
  function taiTruoc(ds, loai) { ds.forEach((h) => { if (document.querySelector(`link[rel="preload"][href="${h}"]`)) return; const l = document.createElement('link'); l.rel = 'preload'; l.as = loai; if (loai === 'image') l.crossOrigin = 'anonymous'; l.href = h; document.head.appendChild(l); }); }
  /** Nạp các phần 3D (tên file s3-*.js), dùng chung cho Tham quan phòng, Tủ đồ, sân trên màn chiếu. */
  const tai3D = (ds) => global.EduLazyLoad.loadScripts([TEP3[0]].concat(ds.flatMap((x) => (x === 'nguoi' ? ['dau', x] : x === 'nen' ? [x, 'khi'] : [x])).map((x) => `js/arena/san3d/s3-${x}.js`))).then(() => global.EduSan3D.napTroi(canhNay())).then(() => global.EduSan3D);
  const TEP_ANH = ['nen', 'nguoi', 'anh'], GOC_PHONG = { w: 1600, h: 720, mat: [0, 8, 19], nhin: [0, 0, 5.1], goc: 34, net: .82 };
  /** Đổi các hình vẽ trong hộp (thẻ có data-anh3 = bộ đồ, data-kieu = nguoi | dau) sang ảnh chụp nhân vật 3D. Không có 3D thì giữ hình vẽ. */
  function anh3(hop) {
    const ds = hop ? [...hop.querySelectorAll('[data-anh3]')] : [];
    if (!ds.length || !ba()) return;
    tai3D(TEP_ANH).then((S3) => ds.forEach((el) => S3.chanDung(BC.norm(el.dataset.anh3), { kieu: el.dataset.kieu }).then((a) => { if (!el.isConnected || el.querySelector('img')) return; el.innerHTML = `<img src="${a}" alt="">`; el.classList.add('la-anh3'); }).catch(() => {}))).catch((e) => console.warn('[Nhân vật 3D]', e && e.message));
  }
  /** Trang chủ không tải bộ 3D: lưu sẵn ảnh nhân vật của em (bộ đồ đã đổi) trên máy để trang chủ dùng. Đồng phục thường thì trang chủ có ảnh sẵn. */
  function luuEm() {
    const l = myLook(), k = BC.pack(l); if (!ba()) return;
    try { const cu = JSON.parse(localStorage.getItem('arena_em_anh6') || 'null'); if (cu && cu.k === k) return; } catch (e) { /* ghi lại */ }
    if (l.dau === 'khong' && l.tay === 'khong' && l.da !== 'd' && l.mat !== 'ram' && !/^(kim|khoi)$/.test(l.toc) && /^(dongphuc|vay)$/.test(l.ao) && (l.ao === 'vay') === ['bob', 'bim', 'duoi', 'dai'].includes(l.toc)) return;
    tai3D(TEP_ANH).then((S3) => S3.chanDung(l, { kieu: 'nguoi' })).then((a) => { try { localStorage.removeItem('arena_em_anh4'); localStorage.setItem('arena_em_anh6', JSON.stringify({ k, a })); } catch (e) { /* máy đầy: thôi */ } }).catch(() => {});
  }
  const KY = 3.195; // một đơn vị tranh theo chiều sâu dài bằng mấy đơn vị theo chiều ngang (0,085 m / 0,0266 m)
  function bo3(luu) { tt3 = 'khong'; if (luu) nho3('0'); if (M3) M3.dung(); box.classList.remove('is-3d', 'is-cho3d'); if (S && S.khung) ve(S.khu, true); }
  function tai3() {
    if (tt3 !== 'cho') return;
    tt3 = 'tai'; taiTruoc(TEP3, 'script'); { const c = canhNay() || {}, k = c.buoi === 'toi' ? '' : /may|mua|phun/.test(c.troi) ? 'am' : c.buoi === 'chieu' ? 'chieu' : 'ngay'; /* giống loaiTroi ở s3-khi.js */ taiTruoc((k ? ['troi-' + k] : []).concat(ANH_SAN).map((x) => `img/san3d/${x}.webp`), 'image'); }
    global.EduLazyLoad.loadScripts(TEP3).then(() => global.EduSan3D.napTroi(canhNay())).then(() => {
      if (tt3 !== 'tai') return;
      M3 = global.EduSan3D.may({ yeu: (ly) => { if (ly === 'mat') M3 = null; bo3(ly === 'cham'); }, moiKhung: () => {}, sauMay: xep3, nghi: () => A.role() !== 'san' || !!document.querySelector('dialog[open]') });
      M3.giu = nho3() === '1';
      /* dựng cảnh từng phần trong lúc em còn xem sân dạng tranh; xong mới chuyển sang 3D */
      return (S && S.khung ? M3.dungTruoc(canh3(), () => tt3 === 'tai' && !!(S && S.khung)) : Promise.resolve(true)).then(() => {
      if (tt3 !== 'tai') return;
      tt3 = 'co';
      if (S && S.khung) { if (S.khu === 'san' && !S.cho.some((c) => c.trong)) ve(S.khu, true); else gan3(); } /* mặt bằng (s3-mat-bang.js) tải cùng gói 3D: dựng lại để có nhãn vật trong phòng */
      });
    }).catch((e) => { console.warn('[Sân trường 3D]', e && e.message); bo3(); });
  }
  /** Gắn cảnh 3D vào khung đang mở. */
  function canh3() {
    const k = KHU[S.khu];
    return { khu: S.khu, canh: S.canh, mo: S.mo, xay: daXay(A.profile()), em: myLook(), yen: reduced(),
      nguoi: k.ai.concat(k.phu || []).map((a) => ({ id: a.id, x: a.x, y: a.y, lon: a.lon, look: a.lon ? null : BC.norm(a.ve || BC.ofName(a.ten + S.khu)), dang: a.dang, doc: a.doc, cap: a.cap, lung: a.lung, trai: a.trai })) };
  }
  function gan3() {
    const me = S;
    try {
      M3.S = S; S.ba = true;
      M3.dat(S.khung, canh3()); if (!M3.C.daVe) box.classList.add('is-cho3d'); /* chờ khung hình đầu rồi mới hiện, không để lộ nền trống */
      M3.tien = M3.tienDich = 0; M3.tuDong = !/[?&]3d=1/.test(location.search); if (!M3.tuDong && M3.muc) { M3.muc = 0; M3.co(); } /* ?3d=1: luôn đủ nét */
    } catch (e) { console.warn('[Sân trường 3D]', e && e.message); bo3(); return; }
    S.xep = [...S.dat.querySelectorAll('.sn-cho, .sn-bien, .sn-nguoi')].map((el) => {
      const ai = el.querySelector('[data-ai]'), c = el.dataset.cho && S.cho.find((x) => x.id === el.dataset.cho);
      return { el, than: el.querySelector('.sn-than'), c: c || null, bien: el.classList.contains('sn-bien'), em: el.classList.contains('sn-em'), id: ai ? ai.dataset.ai : '' };
    }).filter((x) => x.c || x.em || x.id);
    if (M3.C.daVe) { co(); box.classList.remove('is-cho3d'); M3.bat(); M3.veNgay(); return; } /* cảnh đã vẽ rồi (đổi đồ, nhận việc, về lại sân): hiện luôn */
    M3.san().then(() => { if (S !== me || tt3 !== 'co') return; co(); M3.bien(() => { box.classList.remove('is-cho3d'); setTimeout(luuEm, 3000); if (S === me && S.khu === 'san' && !daTq()) thamTruong(); }); M3.bat(); }, () => bo3());
  }
  /** Khối của từng chỗ bấm trong cảnh 3D: [x1, x2, y1, y2, z] (mét). */
  function khoi3(c) {
    const X = global.EduSan3D.X;
    if (c.phong && c.phong !== 'bt') { const x = X(PH[c.phong].x); return [x - 2.8, x + 2.8, .3, 2.9, -.35]; }
    if (c.id === 'bt') return [X(548) - 1.25, X(548) + 1.25, 0, 2.2, .05];
    if (c.id === 'cau') return [X(1000) - 1.7, X(1000) + 1.7, 0, 1.5, global.EduSan3D.Z(366)];
    if (c.id === 'ro') return [X(1186) - 1.3, X(1186) + 1.6, 0, 2.7, global.EduSan3D.Z(366)];
    if (c.id === 'day') return [X(304) - 1.1, X(304) + 1.1, 0, 1.2, global.EduSan3D.Z(374)];
    if (c.id === 'sut') return [X(150) - 1.35, X(150) + 1.35, 0, 1.2, global.EduSan3D.Z(356)];
    if (c.id === 'chay') return [X(858) - 1.3, X(858) + 1.3, 0, .9, global.EduSan3D.Z(372)];
    if (c.id === 'tu') return [X(803) - .55, X(803) + .55, .3, 2.5, -1.5];
    if (c.id === 'xe') return [X(176) - 1.6, X(176) + 1.6, 0, 2.7, -.5];
    if (c.id === 'vao') return [-2.9, 2.9, 0, 3.3, -1.5];
    if (c.id === 'hop') return [X(1004) - 2.3, X(1004) + 2.3, 0, 3.4, .1];
    const x = X(c.x), z = global.EduSan3D.Z(c.y); return [x - .9, x + .9, 0, .5, z];
  }
  /** Cỡ hộp chạm: chỉ ghi khi lệch hơn 1 điểm ảnh so với lần trước (ghi cỡ là trình duyệt phải dàn trang lại). */
  function co3(o, sw, sh, w, h) {
    if (!(Math.abs(w - o.w0) <= 1)) { o.w0 = w; sw.width = w.toFixed(1) + 'px'; }
    if (!(Math.abs(h - o.h0) <= 1)) { o.h0 = h; sh.height = h.toFixed(1) + 'px'; }
  }
  /** Sau mỗi lần máy quay đặt xong: đưa nút, nhãn, bong bóng chữ về đúng chỗ trên cảnh. */
  function xep3() {
    if (!S || !S.xep || !M3) return;
    const E = global.EduSan3D, W3 = M3.w, H3 = M3.h;
    if (S.dl) diLaiKhung(); if (DS) DS.khung3();
    { const ph = S.bay ? '' : M3.phong || ''; if (ph !== S.phongNay) { S.phongNay = ph; hudPhong(ph); box.classList.toggle('is-trong', !!ph); } } /* G3: vào phòng thì hiện thẻ tên phòng, hàng nút các phòng */
    if (S.bb) {
      const on = !!S.ban && !S.bay && M3.coNha() && M3.b > .6; if (on !== S.bbOn) { S.bbOn = on; box.classList.toggle('is-nha', on); }
      if (on) S.bb.forEach((o) => { const q = M3.chieu(E.X(PH[o.id].x), 3.2, -2.4), k = `${q.x.toFixed(1)} ${q.y.toFixed(1)}`; if (o.k !== k) { o.k = k; o.el.style.left = q.x.toFixed(1) + 'px'; o.el.style.top = q.y.toFixed(1) + 'px'; } });
    }
    // đọc trước (bố cục khung trước còn sẵn, đọc không tốn), ghi sau: tránh bắt trình duyệt dàn trang giữa khung hình
    const mieng = (S.luot || 0) % (M3.nheMay ? 4 : 3) ? [] : [...S.dat.querySelectorAll('.sn-mieng')], lech = mieng.map(doMieng); /* đo bóng chữ 3–4 khung hình một lần: mỗi lần đo là trình duyệt phải tính lại kiểu dáng giữa khung */
    if (S.loi && !S.loi.hidden) datLoi();
    mieng.forEach((b, i) => ghiMieng(b, lech[i]));
    const luot = S.luot = (S.luot || 0) + 1, nhip = S.ban || S.bay ? 1 : M3.nheMay ? 5 : 4, coChu = nhip > 1 ? new Set([...S.dat.querySelectorAll('.sn-mieng, .sn-hoi')].map((e) => e.closest('.sn-cho, .sn-bien, .sn-nguoi'))) : null;
    S.xep.forEach((o, i) => { /* vùng bấm trong suốt không cần theo từng khung hình: 4 khung (khung nhỏ: 5) cập nhật một lần, so le nhau; cái đang có chữ thì vẫn theo sát */
      if (nhip > 1 && (luot + i) % nhip && !o.em && (o.kh || o.css || o.an) && !coChu.has(o.el) && !o.el.classList.contains('is-gan') && !o.el.classList.contains('is-dich') && !(S.loiAi && o.id === S.loiAi)) return;
      const st = o.el.style;
      if (o.c && !o.bien) {
        const b = khoi3(o.c), p = M3.chieu(b[0], b[3], b[4]), q = M3.chieu(b[1], b[2], b[4]), r = M3.chieu(b[0], b[2], b[4]), s = M3.chieu(b[1], b[3], b[4]);
        const sau = p.sau || q.sau || r.sau || s.sau, l = Math.min(p.x, r.x), t0 = Math.min(p.y, s.y), t = Math.max(0, t0 - (S.hep && !S.ban && Math.max(q.y, r.y) - t0 < 90 ? 18 : 0)) /* khung hẹp, chỗ thấp (Bảng tin): nới lên trên đầu người đứng trước để vẫn chạm trúng */, w = Math.max(q.x, s.x) - l, h = Math.max(q.y, r.y) - t;
        const an = sau || l > W3 || l + w < 0 || h < (S.ban ? 1 : 8); /* Bản đồ nhìn từ trên xuống: khối thấp chỉ còn vài điểm ảnh, vẫn phải hiện nhãn */ if (o.an !== an) { o.an = an; st.display = an ? 'none' : ''; } if (an) return;
        const ph = o.c.phong && o.c.phong !== 'bt', cx = M3.chieu(ph ? E.X(PH[o.c.phong].x) + 1 : (b[0] + b[1]) / 2, ph ? 1.62 : b[3] * .62, ph ? -2.3 : b[4]);
        const kh = `${l.toFixed(1)} ${t.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} ${cx.x.toFixed(1)} ${cx.y.toFixed(1)} ${W3}`; if (o.kh === kh) return; o.kh = kh; // camera đứng yên: không ghi gì
        if (!o.goc0) { o.goc0 = true; st.left = st.top = '0'; st.setProperty('--cw', '60px'); st.setProperty('--ch', '0px'); }
        st.translate = `${l.toFixed(1)}px ${t.toFixed(1)}px`; /* dời bằng translate, cỡ chỉ ghi khi lệch hơn 1 điểm ảnh: trình duyệt không phải dàn trang mỗi khung */
        co3(o, st, st, w, h);
        const cxl = Math.round(cx.x - l - 30), cyt = Math.round(Math.max(4, cx.y - t)); if (o.cxl !== cxl) { o.cxl = cxl; st.setProperty('--cx', cxl + 'px'); } if (o.cyt !== cyt) { o.cyt = cyt; st.setProperty('--cy', cyt + 'px'); }
        const d = o.den === undefined ? (o.den = o.el.querySelector('.sn-den')) : o.den; if (d) { const dx = Math.round(ghim(cx.x, 60, W3 - 60) - l), dy = Math.round(Math.max(cx.y, 44) - t); if (o.dx !== dx) { o.dx = dx; d.style.left = dx + 'px'; } if (o.dy !== dy) { o.dy = dy; d.style.top = dy + 'px'; } }
        const nh = o.nh === undefined ? (o.nh = o.el.querySelector('.sn-nhan')) : o.nh; if (nh) { const nx = Math.round(ghim(l + w / 2, 72, W3 - 72) - l); if (o.nx !== nx) { o.nx = nx; nh.style.left = nx + 'px'; } } /* nhãn sát mép: kéo vào trong khung, không bị cắt chữ */
        return;
      }
      let X, Y, Z, cao = 0;
      if (o.bien && o.c.trong) { const an = M3.phong !== o.c.trong || !!S.bay; if (o.an !== an) { o.an = an; st.display = an ? 'none' : ''; } if (an) return; X = E.X(o.c.bx); Z = E.Z(o.c.vy); Y = o.c.vcao; }
      else if (o.bien) { X = E.X(o.c.bx || o.c.x); Z = o.c.xay ? E.Z(o.c.y) : Math.min(E.Z(o.c.y), E.Z(S.y) + 2); Y = .75; }
      else { const n = o.em ? M3.emNv : M3.nv[o.id]; if (!n) return; const g = n.goc.position; X = g.x; Y = g.y; Z = g.z; cao = n.cao + (n.yy || 0) * n.ti + .04; }
      const p = M3.chieu(X, Y, Z), an = p.sau || p.x < -90 || p.x > W3 + 90 || p.y > H3 + 260; if (o.an !== an) { o.an = an; st.display = an ? 'none' : ''; } if (an) return;
      if (o.bien) { const kh = p.x.toFixed(1) + ' ' + Math.min(H3 - 12, p.y).toFixed(1); if (o.kh !== kh) { o.kh = kh; st.left = p.x.toFixed(1) + 'px'; st.top = Math.min(H3 - 12, p.y).toFixed(1) + 'px'; } return; }
      const dau = M3.chieu(X, Y + cao, Z), h = Math.max(12, p.y - dau.y), w = Math.max(S.hep && !S.ban ? 32 : 0, h * .42); /* khung hẹp: người trông nhỏ nhưng vùng chạm vẫn đủ cho ngón tay */
      if (!o.goc0) { o.goc0 = true; st.cssText = 'left:0;top:0;margin-left:0;--s:1'; }
      co3(o, st, o.than.style, w, h);
      const css = `${(p.x - o.w0 / 2).toFixed(1)}px ${p.y.toFixed(1)}px`, lop = Math.round(600 - p.d * 12), doY = Math.round(Math.min(0, H3 - 44 - dau.y)); /* --do-y: người sát đáy khung thì nút Đố bạn nhích lên cho đủ chữ */
      if (o.css !== css) { o.css = css; st.translate = css; }
      if (o.lop !== lop) { o.lop = lop; st.zIndex = lop; }
      if (o.doY !== doY) { o.doY = doY; st.setProperty('--do-y', doY + 'px'); }
    });
    if (S.hep) gianNhan();
    S.dat.querySelectorAll('.sn-tieng').forEach((d) => { if (!d._w) return; const p = M3.chieu(...d._w); d.style.left = p.x + 'px'; d.style.top = Math.max(64, p.y) + 'px'; });
  }

  /** Bản đồ trên khung hẹp: nhãn nào đè nhau thì dời sang hàng trống gần nhất (trên hoặc dưới), sát mép thì kéo vào. Chỉ tính lại khi máy quay đã đứng yên hoặc đổi cỡ. */
  function gianNhan() {
    const on = !!S.ban && !S.bay && S.hep && M3.b > .97, k = on ? M3.w + 'x' + M3.h + (M3.b > .999 ? '' : 'x') : '';
    if (S.gianK === k) return; S.gianK = k;
    const ds = [...S.dat.querySelectorAll('.sn-den, .sn-nhan, .sn-bien')]; ds.forEach((e) => { e.style.translate = ''; e.classList.remove('is-doi'); });
    if (!on) return;
    const kh = S.khung.getBoundingClientRect(), o = ds.map((e) => ({ e, r: e.getBoundingClientRect() })).filter((x) => x.r.width && x.r.right > kh.left && x.r.left < kh.right).sort((a, b) => b.r.bottom - a.r.bottom), xong = [];
    o.forEach((x) => {
      const w = x.r.width, h = x.r.height, l = ghim(x.r.left, kh.left + 6, kh.right - w - 6); const de = (t) => xong.some((y) => l < y.l + y.w + 4 && y.l < l + w + 4 && t < y.t + y.h + 5 && y.t < t + h + 5); let t = x.r.top;
      for (let i = 0; i < 80 && de(t); i++) t = x.r.top + (i % 2 ? 1 : -1) * 4 * ((i >> 1) + 1);
      xong.push({ l, t, w, h }); x.dx = l - x.r.left; x.dy = t - x.r.top;
    });
    o.forEach((x) => { x.e.style.translate = `${x.dx.toFixed(1)}px ${x.dy.toFixed(1)}px`; x.e.classList.toggle('is-doi', x.dy > 4); });
  }

  const tiLe = (y) => (y - 110) / 262; // cùng điểm tụ (y = 110) với gạch lát sân: xa nhỏ, gần to, đứng đúng trên nền
  const cho = (x, y) => `left:${x}px;top:${y}px;z-index:${Math.round(y)};--s:${tiLe(y).toFixed(3)}`;
  /** Em: đặt bằng transform (không tính lại bố cục mỗi khung hình), số lẻ để đi không bị nấc từng điểm ảnh. */
  const choEm = (x, y) => `left:0;top:0;z-index:${Math.round(y)};transform:translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) translateY(-100%) scale(${tiLe(y).toFixed(4)})`;
  const nguoi = (hinh, ten, cls, x, y, them, ai, trai) => `<div class="sn-nguoi ${cls}" style="${cls === 'sn-em' ? choEm(x, y) : cho(x, y)}">${ai ? `<button type="button" class="sn-than" data-ai="${ai}" aria-label="Nói chuyện với ${esc(ten)}"${trai ? XOAY : ''}>${hinh}</button>` : `<div class="sn-than"${trai ? XOAY : ''}>${hinh}</div>`}${ten ? `<span class="sn-ten">${esc(ten)}</span>` : ''}${them || ''}</div>`;
  const XOAY = ' style="transform:scaleX(-1)"';
  /** Hình của một người trong sân: thầy cô theo vai, học sinh theo bộ đồ (ve) hoặc theo tên; dang / doc / cap xem arena-ban-art.js. */
  const hinhOf = (a, id) => (ba() ? '' : mauNguoi(a.lon ? B.lon(a.lon, 'that') : B.svg(a.ve || BC.ofName(a.ten + id), { that: true, dang: a.dang, doc: a.doc, cap: a.cap, lat: a.lung })));
  const mauNguoi = (v) => ART.nguoi(v, S && S.canh), emSvg = () => (ba() ? '' : mauNguoi(B.svg(myLook(), EM)));
  const ngay = () => (C && C.dailyOf ? C.dailyOf(A.profile(), A.today()) : null);
  /** Số câu trong Sổ tay câu sai đã đến hạn ôn của em (đọc localStorage, 0 Firebase). */
  const soOn = () => { try { const W = global.EduWrongbook, st = W && W.findByName(A.nickName()); if (!st) return 0; const now = Date.now(); return Object.values(W.studentBook(st.key).items || {}).filter((it) => it.due <= now).length; } catch (e) { return 0; } };
  const nvNay = () => { const p = A.profile(), h = A.today(); return BC.nhiemVu(p, ngay(), { on: soOn(), ht: BC.htXong(p, h), homNay: h }); };
  /** Thanh tiến độ của việc đang làm (chỉ việc có số đếm). */
  const tienHtml = (nv) => (nv.tien ? `<span class="sn-tien"><span class="sn-tien-t" title="${nv.tien.co}/${nv.tien.can}${nv.thuong ? ` · thưởng ${esc(nv.thuong)}` : ''}">${nv.tien.co}/${nv.tien.can}${nv.thuong ? ` · thưởng ${esc(nv.thuong)}` : ''}</span><span class="sn-tien-v" role="progressbar" aria-label="${esc(nv.ngan)}" aria-valuemin="0" aria-valuemax="${nv.tien.can}" aria-valuenow="${Math.min(nv.tien.co, nv.tien.can)}"><i style="width:${Math.round(Math.min(1, nv.tien.co / nv.tien.can) * 100)}%"></i></span></span>` : '');
  const buocHtml = (nv) => (nv.buoc && nv.buoc.n > 1 ? `<small class="sn-buoc">Việc ${nv.buoc.i}/${nv.buoc.n} hôm nay</small>` : '');
  // ── Đi nhanh: mọi chỗ trong trường ở một hàng nút dưới tranh; khác khu thì em ra/vào cổng rồi tự đi tới ──
  // 12/2026: chia 2 nhóm cho dễ tìm. Bấm là vào thẳng phòng (moThang), không bắt em đi bộ qua sân. 5 môn thể thao gom vào Nhà thể chất.
  const DI_NHOM = [['Phòng học', [['san', 'lop'], ['san', 'tin'], ['san', 'tv'], ['san', 'tt']]], ['Phòng chức năng', [['san', 'the'], ['san', 'bt'], ['san', 'tu'], ['cong', 'hop']]]];
  const DI = DI_NHOM.flatMap((n) => n[1]);
  const TEN_DI = { bt: 'Bảng tin', the: 'Nhà thể chất', tu: 'Phòng thay đồ', hop: 'Căn-tin' };
  const KHOA_SVG = '<svg viewBox="0 0 20 22" width="11" height="12" aria-hidden="true"><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.400"/><rect x="2" y="10" width="16" height="11" rx="2" fill="currentColor"/></svg>';
  function diNhanhHtml(khu, mo) {
    const nv = S && S.nv && S.nv.phong;
    void khu;
    return `<nav class="sn-di" aria-label="Vào thẳng phòng">${DI_NHOM.map(([nhom, ds]) => `<div class="sn-di-nhom"><span class="sn-di-t">${nhom}</span>${ds.map(([k, id]) => {
      const khoa = P[id] && !mo[id], ten = TEN_DI[id] || (PH[id] && P[id].ten.replace(/^Phòng (?=Truyền)/, '')) || id, la = id === nv;
      return `<button type="button" class="sn-di-o${khoa ? ' is-khoa' : ''}${la ? ' is-dich' : ''}" data-di="${k}.${id}" title="${khoa ? `Mở sau ${P[id].mo} trận` : 'Vào thẳng'}"${la ? ' aria-current="step"' : ''}>${esc(ten)}${khoa ? KHOA_SVG : ''}</button>`;
    }).join('')}</div>`).join('')}${khuXay()}</nav>`;
  }
  function khuXay() {
    const p = A.profile(), n = daXay(p).length, id = xayTiep(p);
    return id ? `<button type="button" class="sn-di-o sn-di-xay" data-di="san.xay" title="Xây ${esc(thuong(XA[id].ten))}, ${XA[id].gia} xu">Xây trường ${n}/${XAY_TT.length}</button>`
      : `<span class="sn-di-o sn-di-xay is-xong">Trường đã xây xong ${n}/${XAY_TT.length}</span>`;
  }
  /** Vào thẳng (Đi nhanh, nút Vào ... của Việc của em): phòng mở thì vào luôn; phòng khoá thì người gần đó nói cách mở; Tủ đồ, Căn-tin,
      Nhà thể chất mở ngay tại chỗ em đang đứng. Không đi bộ, không đổi khu khi không cần. */
  function moThang(khu, id) {
    if (!S) return; dong();
    if (id === 'the') { moNhaTC(); return; }
    if (id === 'xay') { if (S.khu === 'san') moXay(); else sang('san', moXay); return; }
    const c = choCua(khu).find((x) => x.id === id); if (!c) return;
    if (!c.phong) { c.di(); return; }
    toi(c, true, true);
  }
  function diNhanh(khu, id) {
    if (!S) return;
    dong();
    if (S.khu === khu) { diToi(id); return; }
    // khác khu: đi tới lối ra (Ra cổng / cổng trường) trước cho thấy đường, rồi sang khu kia và đi tiếp
    const loi = S.cho.find((c) => c.id === (S.khu === 'san' ? 'ra' : 'vao'));
    const sau = () => sang(khu, () => diToi(id));
    if (loi && !reduced()) di(loi.x, loi.y, sau); else sau();
  }
  // ── XÂY TRƯỜNG: em góp xu xây lần lượt 5 công trình trên sân (lưu ở hồ sơ biệt danh trên máy, 0 Firebase).
  //    Chỉ công trình kế tiếp có vòng chấm trên mặt sân; tới đó cô Tổng phụ trách hỏi, xây xong thì công trình mọc lên. ──
  const XA = ART.XAY || {}, XAY_TT = ART.XAY_THU_TU || [];
  const daXay = (p) => (Array.isArray(p && p.xay) ? p.xay : []).filter((id, i, a) => XA[id] && a.indexOf(id) === i);
  const xayTiep = (p) => XAY_TT.find((id) => !daXay(p).includes(id)) || null;
  const CAM = {
    hoa: 'Bồn hoa nở đẹp quá. Cảm ơn em đã góp sức cho trường.',
    chau: 'Hành lang có cây xanh rồi, đi học thấy mát mắt hơn hẳn.',
    ghe: 'Giờ ra chơi các bạn có chỗ ngồi đọc sách rồi.',
    cay: 'Cây bàng này lớn lên sẽ cho cả sân bóng mát.',
    den: 'Có đèn sân, buổi tối sân trường sáng rồi. Em đã xây xong cả 5 công trình, trường mình đẹp hơn nhiều.',
  };
  let moiXay = ''; // công trình vừa xây: vẽ lại sân thì cho nó mọc lên một lần
  const xayHtml = (id, cn, moi) => `<svg class="sn-xay" viewBox="0 0 1280 430" style="z-index:${Math.round(XA[id].y)}" aria-hidden="true">${ART.xay(id, cn, moi)}</svg>`;
  /** Danh sách chỗ bấm của khu: thêm vòng "Xây ..." của công trình kế tiếp (chỉ trong sân). */
  function choCua(khu) {
    const ds = KHU[khu].cho.concat(khu === 'san' ? choTrong().concat(choPhu()) : []), id = khu === 'san' && xayTiep(A.profile());
    if (!id) return ds;
    const m = XA[id], [x, y] = m.cho;
    return ds.concat([{ id: 'xay', xay: id, x, y, hop: [x - 58, y - 30, 116, 46], cua: [x - 48, y - 11, 96, 22], den: [x, y - 30], chu: `Xây ${m.ten}, ${m.gia} xu`, nhan: `Xây ${m.ten}`, di: () => moXay() }]);
  }
  const thuong = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  function moXay() {
    const p = A.profile(), id = xayTiep(p);
    if (!id) return;
    const m = XA[id], xu = p.coins || 0, so = daXay(p).length;
    if (xu < m.gia) {
      noi('tpt', `Chỗ này cô định đặt ${thuong(m.ten)}, cần ${m.gia} xu. Em đang có ${xu} xu, còn thiếu ${m.gia - xu} xu. Mỗi câu đúng ở Phòng Tin học được xu, đủ thì em quay lại đây xây nhé.`, [['Đi tới Phòng Tin học', () => diToi('tin')], ['Để sau', dong]]);
      return;
    }
    noi('tpt', `Em góp ${m.gia} xu xây ${thuong(m.ten)} cho trường nhé? Đây là công trình thứ ${so + 1} trên ${XAY_TT.length}. Em còn lại ${xu - m.gia} xu.`, [[`Xây, ${m.gia} xu`, () => lamXay(id)], ['Để sau', dong]]);
  }
  function lamXay(id) {
    const p = A.profile(), m = XA[id];
    if (xayTiep(p) !== id || (p.coins || 0) < m.gia) { dong(); return; }
    p.coins = (p.coins || 0) - m.gia; p.xay = daXay(p).concat(id);
    A.save(); A.refreshWallet(); A.sfx('critical');
    dong(); moiXay = id; ve('san', true);
    const tiep = xayTiep(p), sau = tiep ? ` Công trình tiếp theo là ${thuong(XA[tiep].ten)}, ${XA[tiep].gia} xu.` : '';
    setTimeout(() => { if (S && S.khu === 'san') noi('tpt', CAM[id] + sau); }, reduced() ? 0 : 750);
  }
  /** Lời nhắc xây khi em đủ xu (cô Tổng phụ trách nói lúc em đã xong việc hôm nay). */
  function nhacXay() {
    const p = A.profile(), id = xayTiep(p);
    return id && (p.coins || 0) >= XA[id].gia ? ` Em có ${p.coins} xu, đủ xây ${thuong(XA[id].ten)} rồi, chỗ có vòng chấm trên sân.` : '';
  }
  /** Bụi nhỏ dưới chân (bước chân, công trình vừa mọc): tự xoá khi xong. */
  function bui(x, y, tre) {
    if (!S || !S.dat) return;
    if (ba()) { if (M3C()) M3.C.bui.them(global.EduSan3D.X(x), 0, global.EduSan3D.Z(y), (tre || 0) / 700, 1); return; }
    const b = document.createElement('i');
    b.className = 'sn-bui'; b.setAttribute('aria-hidden', 'true');
    b.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;z-index:${Math.round(y) - 1};--s:${tiLe(y).toFixed(3)};animation-delay:${tre || 0}ms`;
    S.dat.appendChild(b);
    const bo = () => b.remove();
    b.addEventListener('animationend', bo); setTimeout(bo, 900 + (tre || 0));
  }
  /** Ống kính tiến về điểm (x, y) của tranh rồi mờ đi (qua cổng, vào phòng); xong() chạy khi đã mờ. */
  function tienVao(x, y, xong) {
    if (reduced() || !S || !S.sc) { xong(); return; }
    if (ba()) { if (M3C()) M3.tienDich = 1; if (!S.hep) box.classList.add('is-sang'); setTimeout(xong, 300); return; } /* điện thoại: chỉ tiến tới, không loé nền trang */
    const px = x * S.sc + (S.tx || 0), py = y * S.sc + (S.lech || 0);
    box.style.setProperty('--zt', `${(-px * .14).toFixed(1)}px ${(-py * .14).toFixed(1)}px`);
    box.classList.add('is-sang');
    setTimeout(xong, 230);
  }
  // ══ Các nhân vật tương tác: thầy cô, các bạn chào em khi em đi ngang. Các bạn đi lại, chơi với nhau: arena-doi-song.js. ══
  const KHOI = { that: true }, EM = { that: true, lat: true }; // EM: có cả hình nhìn từ sau lưng, đi vào phía trong thì quay lưng lại
  const viTri = (a) => a.x + (a.dx || 0);
  const aiOf = (id) => S && KHU[S.khu].ai.find((x) => x.id === id);
  const nguoiEl = (id) => { const b = box.querySelector(`[data-ai="${id}"]`); return b && b.closest('.sn-nguoi'); };
  /** Quay mặt: phai = nhìn sang phải. */
  function quayVe(id, phai) { if (ba()) { if (M3C()) M3.quayVe(id, phai); return; } const el = nguoiEl(id); if (el) el.querySelector('.sn-than').style.transform = phai ? '' : 'scaleX(-1)'; }
  /** Một người đi ngang tới x (đơn vị tranh), chân tay đánh, tới nơi gọi xong(). Dùng thuộc tính translate nên không đụng vị trí gốc. */
  function diToiX(id, x, xong) {
    const a = aiOf(id), el = nguoiEl(id);
    if (!a || !el || !el.animate) { if (xong) xong(); return; }
    if (ba()) { if (!M3C()) { if (xong) xong(); return; } const me = S; M3.di(id, x, () => { a.dx = x - a.x; if (S === me && xong) xong(); }); return; }
    const tu = a.dx || 0, den = x - a.x, ms = Math.max(200, Math.abs(den - tu) / 110 * 1000);
    quayVe(id, den > tu); el.style.setProperty('--nhip', Math.ceil(ms / 260)); el.classList.add('is-di');
    const an = el.animate([{ translate: `${tu}px 0` }, { translate: `${den}px 0` }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
    an.onfinish = () => { if (el.isConnected) { a.dx = den; el.style.translate = `${den}px 0`; } an.cancel(); el.classList.remove('is-di'); if (xong) xong(); };
  }
  /** Câu nói ngắn trên đầu (tự tắt). */
  function mieng(id, chu, ms) {
    if (M3C() && chu.length > 14 && id !== 'quet') M3.dien(id, 'noi', ms || 2600);
    const el = nguoiEl(id);
    if (!el) return;
    const cu = el.querySelector('.sn-mieng'); if (cu) cu.remove();
    const b = document.createElement('span');
    b.className = 'sn-mieng'; b.textContent = chu; b.style.animationDuration = (ms || 2600) + 'ms';
    el.appendChild(b); setTimeout(() => b.remove(), (ms || 2600) + 60);
    kepMieng(b);
  }
  /** Người đứng sát mép khung (máy quay đang theo em) thì đẩy bong bóng vào trong cho đọc được hết. Gọi lại mỗi khi máy quay lia. */
  function doMieng(b) { // chỉ đọc bố cục, không ghi: gọi nhiều cái liền nhau mà trình duyệt không phải dàn trang lại giữa chừng
    const el = b.parentNode; if (!el) return null;
    const k = box.getBoundingClientRect(), r = b.getBoundingClientRect(), tl = r.width / (b.offsetWidth || 1) || 1;
    const cu = (parseFloat(b.style.getPropertyValue('--lech')) || 0) * tl, L = r.left - cu, P = r.right - cu;
    const n = el.getBoundingClientRect(), giua = (n.left + n.right) / 2;
    const lech = giua < k.left || giua > k.right ? 0 : L < k.left + 8 ? k.left + 8 - L : P > k.right - 8 ? k.right - 8 - P : 0;
    return (lech / tl).toFixed(1) + 'px';
  }
  const ghiMieng = (b, v) => { if (v !== null && b._lech !== v) { b._lech = v; b.style.setProperty('--lech', v); } };
  function kepMieng(b) { ghiMieng(b, doMieng(b)); }
  /** Vẫy tay (tay phải giơ lên, lắc 2 lần). */
  function vay(id) {
    if (ba()) { if (M3C()) M3.dien(id, 'vay', 1500); return; }
    const el = nguoiEl(id), t = el && el.querySelector('.arm-r');
    if (t && t.animate) t.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-150deg)', offset: .25 }, { transform: 'rotate(-115deg)', offset: .45 }, { transform: 'rotate(-150deg)', offset: .65 }, { transform: 'rotate(0)' }], { duration: 1200, easing: 'ease-in-out' });
  }
  /** Em đi ngang qua thì người đó quay sang, vẫy tay chào (mỗi người một lần mỗi lần vào khu, cách nhau ít nhất 2,5 giây). */
  function chaoEm() {
    if (!S || !S.daDi || reduced() || !S.loi || !S.loi.hidden || (DS && DS.trongHang())) return;
    const now = Date.now(); S.chao = S.chao || {};
    if (now - (S.chaoLuc || 0) < 2500) return;
    const a = KHU[S.khu].ai.find((x) => !S.chao[x.id] && (!x.ban || x.song) && !x.luot && Math.abs(viTri(x) - S.x) < 105 && Math.abs(x.y - S.y) < 70);
    if (!a) return;
    S.chao[a.id] = 1; S.chaoLuc = now;
    quayVe(a.id, S.x > viTri(a)); vay(a.id);
    mieng(a.id, a.id === 'bv' || a.id === 'bm' ? 'Chào cháu.' : a.lon ? 'Chào em.' : 'Chào bạn.', 1800);
  }
  /** Em vẫy tay chào (phím 1) hoặc reo mừng (phím 2). Người đứng gần nhất quay sang đáp lại: bạn thì làm theo, người lớn vẫy tay. */
  function cuChi(kieu) {
    if (!S || !S.khung) return;
    const now = Date.now(); if (now - (S.ccLuc || 0) < 1400) return; S.ccLuc = now;
    if (ba()) { if (M3C()) M3.dienEm(kieu, kieu === 'vay' ? 1500 : 1100); }
    else if (!reduced() && S.em) {
      const r = S.em.querySelector('.arm-r'), l = S.em.querySelector('.arm-l'), o = { duration: 1100, easing: 'ease-in-out' };
      if (r && r.animate) r.animate(kieu === 'vay' ? [{ transform: 'rotate(0)' }, { transform: 'rotate(-150deg)', offset: .25 }, { transform: 'rotate(-115deg)', offset: .45 }, { transform: 'rotate(-150deg)', offset: .65 }, { transform: 'rotate(0)' }] : [{ transform: 'rotate(0)' }, { transform: 'rotate(-160deg)', offset: .3 }, { transform: 'rotate(-160deg)', offset: .7 }, { transform: 'rotate(0)' }], o);
      if (kieu === 'mung' && l && l.animate) l.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(160deg)', offset: .3 }, { transform: 'rotate(160deg)', offset: .7 }, { transform: 'rotate(0)' }], o);
    }
    // bản 3D: camera đứng sau lưng em, người đứng sau em nằm ngoài khung nên chỉ chọn người đứng ngang hoặc trước mặt em
    const a = KHU[S.khu].ai.filter((x) => !x.ban && Math.abs(viTri(x) - S.x) < 230 && Math.abs(x.y - S.y) < 110 && (!ba() || x.y <= S.y + 12)).sort((p, q) => Math.abs(viTri(p) - S.x) - Math.abs(viTri(q) - S.x))[0];
    if (!a) return;
    const me = S;
    setTimeout(() => {
      if (S !== me) return;
      quayVe(a.id, S.x > viTri(a)); if (M3C()) M3.nhinEm(a.id);
      if (kieu === 'mung' && !a.lon) { if (M3C()) M3.dien(a.id, global.EduSan3D && global.EduSan3D.dongBlender && global.EduSan3D.dongBlender().includes('nhay') ? 'nhay' : 'mung', 1100); else vay(a.id); mieng(a.id, 'Vui quá.', 1500); return; }
      vay(a.id); mieng(a.id, kieu === 'mung' ? 'Em vui nhỉ.' : a.id === 'bv' || a.id === 'bm' ? 'Chào cháu.' : a.lon ? 'Chào em.' : 'Chào bạn.', 1600);
    }, 450);
  }
  /** Tiếng vang từ một chỗ trong cảnh (trống trường, loa phường), không phải lời của ai. */
  function tieng(x, y, chu, ms, w) { // w: chỗ phát ra tiếng trong cảnh 3D (mét)
    if (!S || !S.dat) return;
    const d = document.createElement('div');
    d.className = 'sn-nguoi sn-tieng'; d.setAttribute('aria-hidden', 'true'); d.style.cssText = cho(x, y) + ';z-index:470;--s:1'; // ở trên cao, không thu nhỏ theo mặt đất
    d.innerHTML = `<span class="sn-mieng">${esc(chu)}</span>`;
    d.firstChild.style.animationDuration = ms + 'ms';
    d._w = w; S.dat.appendChild(d); if (!ba()) kepMieng(d.firstChild); setTimeout(() => d.remove(), ms + 60);
  }
  /** Ba tiếng trống trường. */
  function danhTrong(xong) {
    const t = box.querySelector('.sn-trong');
    if (t && t.animate) t.animate([{ transform: 'none' }, { transform: 'scale(1.06,.95)', offset: .15 }, { transform: 'none', offset: .5 }, { transform: 'none' }], { duration: 620, iterations: 3, easing: 'ease-out' });
    if (M3C()) M3.trong();
    tieng(744, 214, 'Tùng, tùng, tùng', 2200, [2.77, 1.95, -1.05]);
    setTimeout(() => { mieng(['bong', 'nam', 'vy'][Math.floor(Math.random() * 3)], 'Trống ra chơi rồi.', 2200); setTimeout(xong, 2300); }, 1900);
  }
  const loaPhuong = (xong) => { tieng(868, 152, 'Đây là đài truyền thanh phường', 3000, [6.06, 3.1, -.6]); setTimeout(xong, 3200); };
  // ── Đàn chim sẻ nhặt thóc giữa sân: em tới gần thì bay vụt lên, em đi xa rồi mới sà xuống lại ──
  const SE = [[590, 368], [608, 375], [580, 381]];
  const SE_SVG = '<svg viewBox="-9 -10 18 12" width="17" height="11" aria-hidden="true"><path d="M-9-3l5 0q2-4 6-4 1-2 3-2 3 0 3 2l2 1-2 1q0 5-6 5-5 0-7-2z" fill="#8a6446"/><path d="M-3-3q3 3 6 1-2-3-6-1z" fill="#5f4330"/><path d="M1 0l0 2M3 0l0 2" stroke="#5f4330" stroke-width=".8"/><circle cx="6" cy="-7" r=".7" fill="#2a1a12"/></svg>';
  const seHtml = () => SE.map(([x, y], i) => `<i class="sn-se" style="left:${x}px;top:${y}px;z-index:${y}"${i === 1 ? ' data-trai' : ''}>${SE_SVG}</i>`).join('');
  function chimSe() {
    if (!S || S.khu !== 'san' || reduced()) return;
    const xa = Math.hypot(S.x - 594, (S.y - 375) * (ba() ? KY : 1.4));
    if (ba()) { if (M3C() && M3.C.se) { if (S.daDi && xa < 75) M3.C.se.bay(true); else if (xa > 260) M3.C.se.bay(false); } return; }
    if (!S.seBay && S.daDi && xa < 62) {
      S.seBay = true;
      box.querySelectorAll('.sn-se').forEach((b, i) => b.animate && b.animate([{ translate: '0 0', opacity: 1 }, { translate: `${-60 - i * 34}px ${-150 - i * 22}px`, opacity: 1, offset: .7 }, { translate: `${-110 - i * 50}px ${-240 - i * 20}px`, opacity: 0 }], { duration: 900 + i * 110, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'forwards' }));
    } else if (S.seBay && xa > 260) {
      S.seBay = false;
      box.querySelectorAll('.sn-se').forEach((b, i) => { if (!b.animate) return; b.getAnimations().forEach((a) => a.cancel()); b.animate([{ translate: `${120 + i * 30}px -200px`, opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 1100 + i * 160, easing: 'ease-out' }); });
    }
  }
  /** Nơi em cần tới trong khu đang đứng: phòng của nhiệm vụ, hoặc cổng nếu em còn ở ngoài. */
  function dichOf(khu, nv) {
    if (!nv || !nv.phong) return null;
    return khu === 'cong' ? 'vao' : nv.phong;
  }

  /** Đời sống sân trường: dựng một lần, trước lần vẽ sân đầu tiên. */
  function dungDS() { if (!DS && global.EduArenaDoiSong) DS = global.EduArenaDoiSong.tao({ A, B, ART, KHU, box, esc, tiLe, reduced, ba, M3C, myLook, nguoiEl, quayVe, mieng, vay, viTri, bui, danhTrong, loaPhuong, cuChi, noi, dong, hoi, di, chay, sang, ganDay, hop, mo: (d) => mo(d), S: () => S }); }
  function ve(id, giu) {
    if (M3 && M3.bay) M3.thoiBay(); /* dựng lại sân (đổi khu, đổi đồ họa) giữa chuyến tham quan: dừng bay */
    if (S && S.chieu) S.chieu.xong();
    const k = KHU[id], p = A.profile(), con = BC.doLeft(p, A.today()), nv = nvNay(), dich = dichOf(id, nv), mo = {};
    Object.keys(P).forEach((x) => { mo[x] = BC.daMo(p, x); });
    { const R = global.EduArenaRpgCore, cs = R && R.chiSo(p).phong; if (cs) Object.keys(cs).forEach((x) => { mo[x] = cs[x].mo; }); } /* G7: hai phòng khu sau mở theo nhánh kỹ năng (arena-rpg-core.js) */
    const cu = giu && S && S.khu === id && Number.isFinite(S.x) && Number.isFinite(S.y);
    const x0 = cu ? ghim(S.x, 24, W - 24) : k.vao[0], y0 = cu ? ghim(S.y, Y0, Y1) : k.vao[1];
    const cn = canhNay();
    if (id === 'san' && NV) { const L = NV.lich(nvd(), cn && cn.buoi); k.ai.forEach((a) => { if (a.x0 === undefined) { a.x0 = a.x; a.y0 = a.y; } const v = L[a.id]; a.x = v ? v[0] : a.x0; a.y = v ? v[1] : a.y0; }); } /* G5: thầy cô đổi chỗ theo buổi */
    dungDS();
    if (DS) DS.truocVe(id, cu);
    S = { khu: id, x: x0, y: y0, vx: 0, vy: 0, ph: 0, huong: 1, nghieng: 0, dich: null, raf: 0, nv, toi: dich, mo, canh: cn, daDi: cu, ban: banMo };
    S.cho = choCua(id);
    const choHtml = S.cho.map((c) => {
      if (!c.hop) return `<button type="button" class="sn-bien" data-cho="${c.id}" style="left:${c.bx || c.x}px;top:${c.y - 10}px">${c.nhan}</button>`;
      const khoa = c.phong && !mo[c.phong], la = c.id === dich;
      return `<button type="button" class="sn-cho${khoa ? ' is-khoa' : ''}${la ? ' is-dich' : ''}${c.xay ? ' is-xay' : ''}" data-cho="${c.id}" aria-label="${esc(c.chu)}${khoa ? ', chưa mở' : ''}${la ? ', nơi em cần đến' : ''}" style="left:${c.hop[0]}px;top:${c.hop[1]}px;width:${c.hop[2]}px;height:${c.hop[3]}px;--cx:${c.cua[0] - c.hop[0]}px;--cy:${c.cua[1] - c.hop[1]}px;--cw:${c.cua[2]}px;--ch:${c.cua[3]}px">`
        + (khoa ? `<span class="sn-khoa" aria-hidden="true"><svg viewBox="0 0 20 22" width="14" height="16"><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="#fff" stroke-width="2.400"/><rect x="2" y="10" width="16" height="11" rx="2" fill="#fff"/><rect x="9" y="13.500" width="2" height="4" rx="1" fill="#3a2a1e"/></svg>Còn ${Math.max(1, P[c.phong].mo - (p.games || 0))} trận</span>` : '')
        + (c.nhan && !la && !c.xay ? `<span class="sn-nhan"${c.nhanY ? ` style="--nhan-y:${c.nhanY}px"` : ''}>${c.nhan}</span>` : '')
        + (la ? `<span class="sn-den" style="left:${c.den[0] - c.hop[0]}px;top:${c.den[1] - c.hop[1]}px">Đến đây</span>` : '') + '</button>'
        // chỗ xây: vòng nằm trên mặt đất (sau lưng người đứng gần), biển tên nổi lên trên cùng để không bị ai che
        + (c.xay ? `<button type="button" class="sn-bien is-xay" data-cho="xay" style="left:${c.x}px;top:${c.y - 24}px">${c.nhan} · ${XA[c.xay].gia} xu</button>` : '');
    }).join('');
    k.ai.forEach((a) => { a.dx = 0; }); // vẽ lại thì ai về chỗ của mình
    const aiHtml = k.ai.map((a) => nguoi(hinhOf(a, id), a.ten, 'sn-ban' + (a.lon ? ' sn-lon' : ''), a.x, a.y,
      a.do ? `<button type="button" class="sn-do" data-do>${con ? 'Đố bạn' : 'Mai đố tiếp'}</button>` : '', a.id, a.trai)).join('')
      + (k.phu || []).map((a) => nguoi(hinhOf(a, id), '', 'sn-phu' + (a.lon ? ' sn-lon' : '') + (a.lung ? ' is-lung' : ''), a.x, a.y, '', '', a.trai)).join('');
    const lop = ba() ? { xa: '', nen: '', can: '', truoc: '' } : ART.lop(id, mo, cn); // cảnh 3D thì khỏi dựng tranh
    box.classList.toggle('is-3d', ba()); box.classList.toggle('is-cho3d', ba() && !(M3 && M3.kho[id])); // khu đã dựng rồi thì hiện ngay
    box.innerHTML = `<div class="sn-khung${cn ? ` is-${cn.mua} is-${cn.buoi} is-${cn.troi}` : ''}" tabindex="0" role="group" aria-label="${k.ten}. Bấm vào cửa phòng để vào, bấm vào thầy cô hay các bạn để hỏi chuyện. Phím mũi tên để đi.">
      <svg class="sn-lop sn-xa" viewBox="-60 0 1400 430" aria-hidden="true">${lop.xa}</svg>
      <div class="sn-dat"><svg class="sn-nen" viewBox="-20 0 1320 430" aria-hidden="true">${lop.nen}</svg>${id === 'san' && !ba() ? daXay(p).map((x) => xayHtml(x, cn, x === moiXay)).join('') : ''}
        <svg class="sn-duong" viewBox="0 0 1280 430" aria-hidden="true"><path/></svg>
        ${choHtml}${aiHtml}${nguoi(emSvg(), 'Em', 'sn-em', S.x, S.y)}${id === 'san' && !ba() ? (reduced() ? '' : `<i class="sn-bong" style="visibility:hidden">${global.EduArenaDoiSong ? global.EduArenaDoiSong.CAU_SVG : ''}</i>`) + seHtml() : ''}
      </div><svg class="sn-lop sn-can" viewBox="-60 0 1400 430" aria-hidden="true">${lop.can}</svg>${lop.truoc ? `<svg class="sn-lop sn-can sn-truoc" viewBox="-60 0 1400 430" aria-hidden="true">${lop.truoc}</svg>` : ''}${!reduced() && !ba() && ART.hat ? ART.hat(cn) : ''}${ba() ? '<p class="sn-dung">Đang dựng sân trường</p>' : ''}${cn ? `<span class="sn-mua">${esc(cn.ten)}</span>` : ''}${ba() && id === 'san' ? '<div class="sn-dangphong" hidden></div><div class="sn-laban" hidden aria-hidden="true"><i></i><span></span></div>' : ''}<div class="sn-loi" role="dialog" aria-live="polite" hidden></div></div>
      ${tayHtml()}<div class="sn-duoi"><p class="sn-nv" role="status" title="${esc(nv.viec)}"><b>${nv.phong ? 'Việc của em' : 'Xong việc'}</b>${buocHtml(nv)} <span>${esc(nv.ngan || nv.viec)}</span></p>
        ${tienHtml(nv)}${nv.phong ? `<button type="button" class="sn-dua" data-dua>Vào ${esc(P[nv.phong].ten)}</button>` : ''}
        <div class="sn-nut"><button type="button" class="sn-bd sn-emten" data-doiten title="Biệt danh: xu và kỷ lục lưu theo tên này trên máy. Bấm để đổi">${esc(tenEm() || 'Đặt biệt danh')}</button>
          <button type="button" class="sn-bd" data-rpg title="Cấp, nhánh kỹ năng và túi đồ của em (phím C)">Nhân vật <kbd>C</kbd></button>
          <button type="button" class="sn-bd" data-bd aria-pressed="${banMo}" title="Xem toàn cảnh trường và vào thẳng phòng (phím M)">Bản đồ <kbd>M</kbd></button>
          <details class="sn-them"><summary class="sn-bd">Thêm</summary><div class="sn-them-o">
            <button type="button" data-cc title="Phím 1. Phím 2: reo mừng">Vẫy tay chào <kbd>1</kbd></button>
            <button type="button" data-toanha>Vào Toà nhà 4 tầng</button>
            ${id === 'san' ? '<button type="button" data-tq>Tham quan trường</button>' : ''}
            ${camUng() ? `<button type="button" data-tay-bat>Phím ảo: ${nhoTay() ? 'đang bật, bấm để tắt' : 'đang tắt, bấm để bật'}</button>` : ''}
            ${coGpu() ? `<button type="button" class="sn-3dn" data-3d>Đồ họa: ${ba() ? '3D, đổi sang Tranh vẽ cho nhẹ' : 'Tranh vẽ, đổi sang 3D'}</button>` : ''}
            <button type="button" data-gv>Thầy cô: mở phòng cho cả lớp</button></div></details></div>${diNhanhHtml(id, mo)}</div>`;
    thuGonTen();
    box.classList.toggle('is-ban', banMo); box.classList.toggle('co-tay', !!box.querySelector('.sn-tay'));
    S.khung = box.querySelector('.sn-khung'); S.dat = box.querySelector('.sn-dat'); S.xaLop = box.querySelector('.sn-xa'); S.canLop = box.querySelector('.sn-can'); S.truocLop = box.querySelector('.sn-truoc'); S.bui = S.truocLop ? [...S.truocLop.querySelectorAll('.sn-khomla')].map((el) => ({ el, x: +el.dataset.x, r: +el.dataset.r, c: +el.dataset.c, mo: false })) : []; S.em = box.querySelector('.sn-em'); S.loi = box.querySelector('.sn-loi'); S.duong = box.querySelector('.sn-duong path');
    S.em.insertAdjacentHTML('beforeend', '<button type="button" class="sn-gan" data-gan hidden></button>'); S.gan = S.em.querySelector('.sn-gan');
    /* Bản đồ kiểu nhà búp bê (3D, khung rộng): mỗi phòng một thẻ giấy dán nổi trên phòng đã nhấc mái; đọc hồ sơ trên máy, 0 Firebase */
    S.bb = null;
    if (ba() && id === 'san') {
      S.khung.insertAdjacentHTML('beforeend', `<div class="sn-bb">${NHA_BB.map((ph) => { const [t, c, nut] = theNha(ph, p, nv); return `<button type="button" data-bb="${ph}"${ph === nv.phong ? ' class="is-dich"' : ''}><b>${esc(t)}</b><span>${esc(c)}</span><i>${nut}</i></button>`; }).join('')}</div>`);
      S.bb = [...S.khung.querySelectorAll('[data-bb]')].map((el) => ({ el, id: el.dataset.bb, k: '' }));
      S.khung.insertAdjacentHTML('beforeend', khuBang(p));
    }
    // Nhãn chỉ hiện khi em lại gần (bớt rối, nhìn vào em và việc cần làm); mở Bản đồ thì hiện hết
    S.nhan = [...box.querySelectorAll('.sn-cho, .sn-bien, .sn-ban')].map((el) => {
      const c = el.dataset.cho && S.cho.find((x) => x.id === el.dataset.cho), a = !c && el.querySelector('[data-ai]') && k.ai.find((x) => x.id === el.querySelector('[data-ai]').dataset.ai);
      return c ? { el, x: c.x, y: c.y, sat: c.sat } : a ? { el, a, y: a.y } : null;
    }).filter(Boolean);
    co(); ganDay();
    if (tt3 === 'co') gan3(); else tai3();
    if (!S.khung) return;
    if (tt3 === 'khong' && id === 'san' && !daTq()) { const me = S; setTimeout(() => { if (S === me && !S.bay) thamTruong(); }, reduced() ? 0 : 700); } /* Tranh vẽ: lần đầu cũng có Tham quan trường, dạng trình chiếu ảnh */
    k.ai.forEach((a) => { a.ban = 0; }); if (DS) DS.bat();
    if (id === 'san') diLaiBat();
    if (moiXay && id === 'san') { const m = XA[moiXay]; moiXay = ''; if (!reduced()) for (let i = 0; i < 7; i++) bui(m.x - 50 + i * 16.6, m.y + 2, i * 40); }
    // Nhiệm vụ mới: thầy cô gần nhất nhắc một lần (lần sau chỉ còn dòng "Việc của em" và vạch chỉ đường)
    if (nv.phong && p.sanNv !== nv.id) { p.sanNv = nv.id; A.save(); setTimeout(() => { if (S && S.khu === id) giaoViec(); }, reduced() ? 0 : 450); }
  }
  /* ── Phím ảo cho điện thoại: đĩa đi lại bên trái (kéo ngón cái về hướng nào thì em đi hướng đó, kéo hết cỡ thì chạy),
     nút việc bên phải (đứng gần cửa hay người thì là Vào, Hỏi, Chơi; không thì Vẫy tay). Chạm xuống sân để đi vẫn dùng như cũ.
     Lựa chọn bật tắt nhớ trên máy (localStorage), 0 mạng. ── */
  const KHOA_TAY = 'arena_phim_ao', KHOA_TAY_QUEN = 'arena_phim_ao_quen';
  const camUng = () => { try { return global.matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
  const nhoTay = (v) => { try { if (v === undefined) return localStorage.getItem(KHOA_TAY) !== '0'; localStorage.setItem(KHOA_TAY, v ? '1' : '0'); } catch (e) { /* máy chặn lưu: thôi */ } return v === undefined ? true : v; };
  const quenTay = (v) => { try { if (v) localStorage.setItem(KHOA_TAY_QUEN, '1'); return localStorage.getItem(KHOA_TAY_QUEN) === '1'; } catch (e) { return true; } };
  const MUI_TAY = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4l7 10H3z" fill="currentColor"/></svg>';
  function tayHtml() {
    if (!camUng() || !nhoTay()) return '';
    return `<div class="sn-tay"><div class="sn-dia" data-dia aria-hidden="true">${['len', 'phai', 'xuong', 'trai'].map((x) => `<i class="sn-mui is-${x}">${MUI_TAY}</i>`).join('')}<b class="sn-num"></b></div>${quenTay() ? '' : '<p class="sn-tay-meo">Kéo nút tròn để đi, kéo hết cỡ để chạy</p>'}<button type="button" class="sn-viec" data-tay aria-label="Vẫy tay chào"><span>Vẫy tay</span></button></div>`;
  }
  /** Chữ ngắn trên nút việc. */
  const chuViec = (g) => (!g ? 'Vẫy tay' : g.a ? (g.a.do ? 'Đố' : 'Hỏi') : /^(Đấu|Ném|Đá|Nhảy|Đánh|Kéo|Chạy) /.test(chuGan(g)) ? 'Chơi' : (/^(Vào|Chơi|Xem|Mở|Ra|Xây)(?= )/.exec(chuGan(g)) || ['Vào'])[0]);
  let tay = null; /* { id, x, y: tâm đĩa, R } khi ngón tay đang giữ đĩa */
  function tayDi(px, py) {
    const dia = box.querySelector('[data-dia]'); if (!tay || !dia || !S || !S.em) return;
    let dx = (px - tay.x) / tay.R, dy = (py - tay.y) / tay.R; const d = Math.hypot(dx, dy), k = d > 1 ? 1 / d : 1;
    dia.querySelector('.sn-num').style.transform = `translate(${(dx * k * tay.R * .56).toFixed(1)}px, ${(dy * k * tay.R * .56).toFixed(1)}px)`;
    const di = d > .2, chayNhanh = d > .92; dia.classList.toggle('is-chay', di && chayNhanh);
    const goc = Math.atan2(dy, dx) * 180 / Math.PI; [['is-phai', 0], ['is-xuong', 90], ['is-trai', 180], ['is-len', -90]].forEach(([c, g]) => dia.querySelector('.sn-mui.' + c).classList.toggle('is-bam', di && Math.abs(((goc - g + 540) % 360) - 180) < 62));
    if (S.quaCong || S.bay || S.dangVao || !trongSan()) return; /* đang tự đi qua cổng, đang tham quan: chờ xong */
    if (!di) { S.phim = null; return; }
    if (banMo) banDo(false);
    if (!S.sc && !co()) return;
    if (!S.phim) { dong(); S.dich = null; S.daDi = true; dauCham(null); }
    S.dich = null; S.phim = { x: dx, y: dy, chay: chayNhanh, luc: chayNhanh ? 1 : Math.max(.45, Math.min(1, d / .8)) };
    chay();
  }
  /** Máy quay đang xoay: hướng trên phím, trên đĩa là hướng trên màn hình (Lên = đi ra xa máy quay). */
  const huongMay = (h) => { if (!M3C()) return h; const g = M3.goc || 0, c = Math.cos(g), s = Math.sin(g); return { x: h.x * c + h.y * s, y: h.y * c - h.x * s }; };
  function tayTha() {
    if (!tay) return; tay = null; if (S) S.phim = null;
    const dia = box.querySelector('[data-dia]'); if (!dia) return;
    dia.classList.remove('is-giu', 'is-chay'); dia.querySelector('.sn-num').style.transform = ''; dia.querySelectorAll('.is-bam').forEach((e) => e.classList.remove('is-bam'));
  }
  /** Vừa khung: chiều cao khung theo màn (máy tính chừa đủ chỗ cho thanh "Việc của em", điện thoại cho tranh to). Tỉ lệ gốc sc0 = thấy trọn
      bề ngang (máy tính) hoặc trọn chiều cao (điện thoại); camera phóng thêm quanh em, Bản đồ thì lùi về sc0. */
  function co() {
    if (!S || !S.khung || !S.khung.clientWidth) return false;
    const cw = S.khung.clientWidth, hep = cw < 820;
    const o = box.querySelector('.sn-duoi'), d = !hep && o, chua = d ? d.offsetHeight + 18 : 52; S.ih = global.innerHeight;
    const cao = Math.max(hep ? 270 : (H - 54) * cw / W, Math.min(hep ? ghim(cw * .9, 270, 400) : H * cw / W, global.innerHeight - S.khung.getBoundingClientRect().top - global.scrollY - chua));
    if (ba()) { // 3D: khung cao hơn cho thấy trời, mặt sân; không còn bị buộc theo tỉ lệ tranh
      const con = global.innerHeight - S.khung.getBoundingClientRect().top - global.scrollY; /* điện thoại: khung cao hết phần còn trống trên thanh Việc của em, để thấy nhiều sân hơn */
      const c3 = Math.round(hep ? Math.max(300, Math.min(480, con - chua), Math.min(660, con - (S.ban ? S.dcao || 150 : (S.dcao = o ? o.offsetHeight : 132)) - 18)) : camUng() && global.innerHeight < 520 ? Math.max(240, con - 10) /* điện thoại xoay ngang: khung vừa trọn màn, không phải cuộn */ : Math.max(360, Math.min(cw * .58, con - chua)));
      S.khung.style.height = c3 + 'px'; S.cw = cw; S.cao = c3; S.hep = hep; S.sc0 = S.sc = 1; S.zt = S.z = zoomMuc(); if (M3C()) { const cu = M3.cv.width + 'x' + M3.cv.height; M3.co(); if (M3.chay && cu !== M3.cv.width + 'x' + M3.cv.height) M3.veNgay(); } may(); return true;
    }
    S.khung.style.height = cao + 'px';
    S.sc0 = hep ? cao / H : cw / W; S.khung.style.setProperty('--bu', Math.max(1, hep ? H / cao : 1).toFixed(3)); /* khung hẹp thu tranh nhỏ lại: chữ trên nhãn phóng bù để vẫn đọc được */ S.cw = cw; S.cao = cao; S.hep = hep;
    S.zt = zoomMuc(); S.z = S.zt;
    may();
    return true;
  }
  const zoomMuc = () => (S.ban ? 1 : S.hep ? ZOOM_DT : ZOOM_PC);
  /** Camera. dt: đang chạy vòng thì trôi mềm (thu phóng, theo em, nhìn trước theo hướng đi); không có dt thì đặt ngay.
      Trả về true khi còn phải trôi tiếp. */
  function may(dt) {
    if (ba()) { S.z = S.zt; duong(); return false; } // máy quay 3D tự theo em (s3-may.js)
    const mem = dt !== undefined && Number.isFinite(S.tx) && Number.isFinite(S.ty), k = mem ? 1 - Math.exp(-dt * 6) : 1;
    S.z = mem && Math.abs(S.zt - S.z) > .002 ? S.z + (S.zt - S.z) * k : S.zt;
    const sc = S.sc = S.sc0 * S.z, thuaX = W * sc - S.cw, thuaY = H * sc - S.cao, vh = S.cao / sc;
    const lead = S.ban ? 0 : ghim((S.vx || 0) * (S.hep ? .16 : .32), -120, 120);
    const dx = thuaX > 1 ? -ghim((S.x + lead) * sc - S.cw / 2, 0, thuaX) : -thuaX / 2;
    const dy = thuaY <= 0 ? -thuaY : S.ban ? -thuaY : -ghim((S.y - MAT * vh) * sc, 0, thuaY);
    const con = mem && (Math.abs(dx - S.tx) > .4 || Math.abs(dy - S.ty) > .4 || Math.abs(S.zt - S.z) > .002);
    S.tx = con ? S.tx + (dx - S.tx) * k : dx; S.ty = con ? S.ty + (dy - S.ty) * k : dy; S.lech = S.ty;
    S.dat.style.transform = `translate3d(${S.tx.toFixed(2)}px, ${S.ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
    const giua = -thuaX / 2; // lớp xa, lớp cận lệch quanh điểm giữa sân: đứng giữa thì ba lớp khớp nhau
    S.xaLop.style.transform = `translate3d(${(giua + (S.tx - giua) * TROI_XA - 60 * sc).toFixed(2)}px, ${(S.ty * .9).toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
    S.canLop.style.transform = `translate3d(${(giua + (S.tx - giua) * TROI_CAN - 60 * sc).toFixed(2)}px, 0, 0) scale(${sc.toFixed(4)})`;
    if (S.truocLop) S.truocLop.style.transform = `translate3d(${(giua + (S.tx - giua) * TROI_TRUOC - 60 * sc).toFixed(2)}px, ${(S.cao - H * sc).toFixed(2)}px, 0) scale(${sc.toFixed(4)})`; /* neo mép dưới khung */
    if (S.truocLop) { const gx = giua + (S.tx - giua) * TROI_TRUOC, ex = S.tx + S.x * sc, ey = S.ty + S.y * sc, day = S.cao + 12 * sc; S.bui.forEach((b) => { const mo = Math.abs(gx + b.x * sc - ex) < (b.r + (b.mo ? 40 : 30)) * sc && ey + 26 * sc > day - b.c * 1.15 * sc; if (mo !== b.mo) { b.mo = mo; b.el.classList.toggle('is-mo', mo); } }); } /* em (cả nhãn tên) nằm sau bụi nào thì bụi đó mờ; ra xa thêm một chút mới hiện lại, khỏi chớp */
    duong();
    if (con) { box.querySelectorAll('.sn-mieng').forEach(kepMieng); if (S.loi && !S.loi.hidden) datLoi(); }
    return con;
  }
  /* ── Tham quan trường (12/2026): máy quay bay qua 5 chặng, đường bay dựng trong Blender (scripts/blender/may-quay.py,
     data/may-quay-blender.json, 1 tệp tĩnh ~20 KB, tải khi cần). Lần đầu vào sân 3D thì tự chạy, nhớ bằng localStorage (0 Firebase);
     xem lại ở Thêm > Tham quan trường. Luôn có Bỏ qua (cả phím Esc); máy giảm chuyển động thì cắt cảnh, không bay. */
  const KHOA_TQ = 'arena_tham_quan_v1', CHAO_TQ = { san: [['tpt', 'chao']], lop: [['cn', 'gioithieu'], ['ngo2', 'phatbieu', 300], ['ngo1', 'phatbieu', 900]], tin: [['thay', 'gioithieuP']], tv: [['tt1', 'gioithieu']] }; /* chặng → [người, động tác Blender, trễ ms]: cô Tổng phụ trách chào đón, thầy cô đưa tay về phía cửa phòng mình (thầy Tin đứng bên phải cửa nên dùng tay phải), hai bạn ngó vào lớp giơ tay phát biểu */
  let DTQ = null;
  const taiTq = () => (DTQ ? Promise.resolve(DTQ) : global.fetch ? global.fetch('data/may-quay-blender.json').then((r) => (r.ok ? r.json() : null)).then((j) => (DTQ = j && j.chuong && j.vi && j.vi.length ? j : null)).catch(() => null) : Promise.resolve(null));
  const daTq = () => { try { return localStorage.getItem(KHOA_TQ) === '1'; } catch (e) { return true; } };
  function chuTq(id) {
    if (id === 'san') return ['Sân trường', 'Chào mừng em đến trường! Các phòng nằm quanh sân. Em đi tới cửa phòng nào thì vào phòng đó.'];
    if (id === 'tu') return ['Phòng thay đồ', 'Dùng xu kiếm được để chọn tóc, quần áo, mũ, kính cho nhân vật của em.'];
    const ph = P[id]; if (!ph) return [id, ''];
    const khoa = ph.mo && !BC.daMo(A.profile(), id), muc = ph.muc.charAt(0).toUpperCase() + ph.muc.slice(1);
    return [ph.ten, `${muc}.${khoa ? ` Phòng mở khi em đã luyện ${ph.mo} trận ở Phòng Tin học.` : ''}`];
  }
  /* ── Trình chiếu ảnh (giai đoạn 5): máy yếu, chế độ Tranh vẽ. Ảnh tranh giấy Blender chụp sẵn đúng góc máy từng chặng
     (scripts/blender/anh-giay.py → img/tham-quan/<chặng>.webp, ~30 KB mỗi ảnh, chỉ tải khi chiếu). Người dẫn là tranh giấy của sân. ── */
  const CHANG_ANH = ['san', 'lop', 'tin', 'tu', 'tv'], DAN_ANH = { san: 'tpt', lop: 'chunhiem', tin: 'tin', tv: 'thuthu' }, GIAY_ANH = 6500;
  function chieuTq() {
    if (banMo) banDo(false);
    dong(); S.bay = true; box.classList.add('is-bay');
    S.khung.insertAdjacentHTML('beforeend', `<div class="sn-tq is-chieu" role="region" aria-label="Tham quan trường">
      <div class="sn-tq-anh"><img alt="" decoding="async"><span class="sn-tq-dan" aria-hidden="true"></span></div>
      <button type="button" class="sn-tq-bo" data-tq-bo>Bỏ qua <kbd>Esc</kbd></button>
      <div class="sn-tq-the" aria-live="polite"><b></b><span></span></div>
      <div class="sn-tq-chang">${CHANG_ANH.map((c, i) => `<button type="button" data-tq-i="${i}">${esc(chuTq(c)[0])}</button>`).join('')}</div></div>`);
    const el = S.khung.querySelector('.sn-tq'), img = el.querySelector('img'), dan = el.querySelector('.sn-tq-dan'), me = S;
    let hen = 0;
    const Q = {
      den(i) {
        const id = CHANG_ANH[i]; if (!id) return;
        const [t, c] = chuTq(id), d = DAN_ANH[id];
        img.src = `img/tham-quan/${id}.webp`; if (CHANG_ANH[i + 1]) new Image().src = `img/tham-quan/${CHANG_ANH[i + 1]}.webp`; /* tải trước ảnh sau */
        dan.innerHTML = d ? mauNguoi(B.lon(d, 'that')) : emSvg();
        el.querySelector('.sn-tq-the b').textContent = t; el.querySelector('.sn-tq-the span').textContent = c;
        el.querySelectorAll('[data-tq-i]').forEach((b) => b.setAttribute('aria-current', String(+b.dataset.tqI === i)));
        clearTimeout(hen); if (!reduced()) hen = setTimeout(() => (CHANG_ANH[i + 1] ? Q.den(i + 1) : Q.xong()), GIAY_ANH); /* giảm chuyển động: không tự chuyển, em bấm nút chặng */
      },
      xong() {
        clearTimeout(hen); try { localStorage.setItem(KHOA_TQ, '1'); } catch (e) { /* chế độ riêng tư: lần sau lại xem */ }
        el.remove(); box.classList.remove('is-bay'); if (me.chieu === Q) { me.chieu = null; me.bay = false; } if (S === me && S.khung) S.khung.focus({ preventScroll: true });
      },
    };
    S.chieu = Q; Q.den(0);
    return Promise.resolve(true);
  }
  function thamTruong() {
    if (S && S.khu === 'san' && !S.bay && tt3 === 'khong' && S.khung) return chieuTq();
    if (!S || S.khu !== 'san' || S.bay || !M3C() || !M3.choiBay) return Promise.resolve(false);
    return taiTq().then((d) => {
      if (!d || !S || S.khu !== 'san' || S.bay || !M3C()) return false;
      if (banMo) banDo(false);
      dong(); S.bay = true; box.classList.add('is-bay');
      const ten = d.chuong.map((c) => chuTq(c.id)[0]);
      S.khung.insertAdjacentHTML('beforeend', `<div class="sn-tq" role="region" aria-label="Tham quan trường">
        <button type="button" class="sn-tq-bo" data-tq-bo>Bỏ qua <kbd>Esc</kbd></button>
        <div class="sn-tq-the" aria-live="polite"><b></b><span></span></div>
        <div class="sn-tq-chang">${ten.map((t, i) => `<button type="button" data-tq-i="${i}">${esc(t)}</button>`).join('')}</div></div>`);
      const el = S.khung.querySelector('.sn-tq'), me = S;
      M3.choiBay(d, {
        yen: reduced(),
        chang: (i, id) => { const [t, c] = chuTq(id); if (!reduced()) (CHAO_TQ[id] || []).forEach(([ai, dg, tre]) => setTimeout(() => { if (S === me && S.bay && M3C() && global.EduSan3D.dongBlender().includes(dg)) M3.dien(ai, dg); }, tre || 0)); el.querySelector('.sn-tq-the b').textContent = t; el.querySelector('.sn-tq-the span').textContent = c; el.querySelectorAll('[data-tq-i]').forEach((b) => b.setAttribute('aria-current', String(+b.dataset.tqI === i))); },
        xong: () => { try { localStorage.setItem(KHOA_TQ, '1'); } catch (e) { /* chế độ riêng tư: lần sau lại xem */ } el.remove(); box.classList.remove('is-bay'); if (S === me) { S.bay = false; S.khung.focus({ preventScroll: true }); } },
      });
      return true;
    });
  }
  const thoiTq = () => { if (S && S.chieu) S.chieu.xong(); else if (M3C() && M3.bay) M3.thoiBay(); };
  /* ── Bản đồ kiểu nhà búp bê (giai đoạn 2): thẻ phòng; bấm thì máy bay xuống cửa phòng theo đường dựng trong Blender (may-quay-blender.json xuong) ── */
  const NHA_BB = ['lop', 'tin', 'tv', 'tt'];
  function theNha(ph, p, nv) {
    const P1 = P[ph];
    if (!BC.daMo(p, ph)) return [P1.ten, `Mở khi em luyện đủ ${P1.mo} trận, em có ${p.games || 0} trận`, 'Xem'];
    if (nv.phong === ph) return [P1.ten, `Việc của em: ${nv.ngan || nv.viec}`, 'Vào'];
    return [P1.ten, P1.muc.charAt(0).toUpperCase() + P1.muc.slice(1), 'Vào'];
  }
  /** G6: Bản đồ nhà búp bê: dải "Khu sau trường" ở mép trên (đúng chỗ vườn sau): hai phòng mở theo nhánh kỹ năng (arena-rpg-core.js). Phòng học, chỗ trong sân đã có thẻ, nhãn riêng. */
  function khuBang(p) {
    const R = global.EduArenaRpgCore, cs = R && R.chiSo(p).phong;
    if (!cs) return '';
    return `<aside class="sn-khubang" aria-label="Khu sau trường"><b>Khu sau trường</b><button type="button" data-toanha class="is-mo">Toà nhà 4 tầng</button>${Object.keys(cs).map((id) => `<${cs[id].mo ? `button type="button" data-kb-sau="${id}"` : 'span'} class="${cs[id].mo ? 'is-mo' : 'is-khoa'}" title="${cs[id].mo ? 'Đã mở' : `Mở khi nhánh ${esc(cs[id].ten)} đạt bậc ${cs[id].can} (phím C xem nhánh)`}">${id === 'mang' ? 'Phòng Mạng' : 'Phòng Điều tra'}<em>${cs[id].mo ? 'đã mở, bấm để tới' : `${esc(cs[id].ten)}, bậc ${cs[id].can}`}</em></${cs[id].mo ? 'button' : 'span'}>`).join('')}</aside>`;
  }
  /** G7: từ dải Khu sau trường trên Bản đồ: máy quay hạ xuống, em đứng luôn ở lối đi trong phòng (dịch chuyển nhanh, không mờ màn). */
  function sauVao(ph) {
    const M = MB(); banDo(false);
    if (!M || !S.mo[ph]) return;
    const t = M.NUT['trong_' + ph], g = M.veNg(t[0], t[1]); S.dich = null; S.x = g[0]; S.y = g[1]; S.daDi = true; dat();
  }
  function nhaVao(ph) {
    const d = DTQ && DTQ.xuong && DTQ.xuong[ph];
    banDo(false);
    if (!d || reduced() || !M3C() || !M3.choiBay) { moThang('san', ph); return; }
    S.bay = true; box.classList.add('is-xuong');
    const me = S, n = d.vi.length - 1;
    const vaoCanh = MB() && PH[ph] && BC.daMo(A.profile(), ph); /* G6: phòng đã mở thì sà xuống là đứng luôn trong phòng (một cảnh liền), thẻ phòng hiện nút Vào */
    M3.choiBay({ fps: DTQ.fps, chuong: [{ id: ph, tu: 0, den: n }], vi: d.vi, nhin: d.nhin, goc: d.goc }, { xong: () => { box.classList.remove('is-xuong'); if (S !== me) return; S.bay = false;
      if (vaoCanh) { const M = MB(), t = M.NUT['trong_' + ph], g = M.veNg(t[0], t[1]); S.dich = null; S.x = g[0]; S.y = g[1]; S.daDi = true; dat(); return; }
      moThang('san', ph); } });
  }
  /** Bản đồ: lùi camera ra toàn cảnh, hiện mọi nhãn và hàng Đi nhanh; tắt thì camera trở lại sau lưng em. */
  function banDo(on) {
    if (!S || !S.khung) return;
    if (on && ba()) taiTq().then((d) => { if (d && d.ban && M3) M3.banDo = d.ban; }); /* góc máy Bản đồ dựng trong Blender: tải khi mở lần đầu */
    banMo = S.ban = !!on;
    box.classList.toggle('is-ban', banMo);
    const b = box.querySelector('[data-bd]'); if (b) b.setAttribute('aria-pressed', banMo);
    S.zt = zoomMuc();
    if (reduced()) may(); else vong();
  }
  /** Vạch chấm từ chân em tới cửa cần vào. */
  function duong() {
    const c = S.toi && S.cho.find((x) => x.id === S.toi);
    if (ba()) {
      if (!M3C()) return;
      const xa = c && !S.ban && !S.bay && Math.hypot(c.x - S.x, (c.y - S.y) * KY) > 45, M = MB(), D = M3.C.duong;
      if (M && D.datChan) duongChan(xa ? c : null, M, D); else { D.dat(xa ? S : null, c); laBan(null); }
      return;
    }
    if (!c || !S.duong) { if (S.duong) S.duong.setAttribute('d', ''); return; }
    const gan = Math.hypot(c.x - S.x, c.y - S.y) < 40;
    S.duong.setAttribute('d', gan ? '' : `M${S.x.toFixed(0)} ${(S.y - 4).toFixed(0)}Q${((S.x + c.x) / 2).toFixed(0)} ${Math.min(Y1, Math.max(S.y, c.y) + 30).toFixed(0)} ${c.x} ${c.y}`);
  }
  /** G5: vệt chân theo đường đi thật của mặt bằng (lên hiên, qua cửa), tính lại khi em đi được một đoạn; la bàn nhỏ ở góc. */
  function duongChan(c, M, D) {
    const E = global.EduSan3D, ex = E.X(S.x), ez = E.Z(S.y);
    if (!c) { if (S.chanK) { S.chanK = ''; D.datChan(null, M3.C); } laBan(null); return; }
    const den = c.phong && M.NUT['cua_' + c.phong] ? 'cua_' + c.phong : M.ganNhat(E.X(c.x), E.Z(c.y));
    if (S.chanK !== den || !S.chanO || Math.hypot(ex - S.chanO[0], ez - S.chanO[1]) > .45) {
      S.chanK = den; S.chanO = [ex, ez]; S.chanD = M.duongTu(ex, ez, den) || [[ex, ez], [E.X(c.x), E.Z(c.y)]];
      D.datChan(S.chanD, M3.C);
    }
    laBan(c);
  }
  function laBan(c) {
    const el = S && S.khung && S.khung.querySelector('.sn-laban'); if (!el) return;
    const ds = S.chanD, an = !c || !ds || ds.length < 2 || !!S.bay || !!S.ban;
    if (el.hidden !== an) el.hidden = an;
    if (an) return;
    const E = global.EduSan3D, ex = E.X(S.x), ez = E.Z(S.y), t = ds.find((d, i) => i && Math.hypot(d[0] - ex, d[1] - ez) > 1.2) || ds[ds.length - 1];
    const f = M3.cam.getWorldDirection(new global.THREE.Vector3()), tx = t[0] - ex, tz = t[1] - ez;
    const g = Math.round(Math.atan2(f.x * tz - f.z * tx, f.x * tx + f.z * tz) * 180 / Math.PI), m = Math.round(ds.reduce((s2, d, i) => s2 + (i ? Math.hypot(d[0] - ds[i - 1][0], d[1] - ds[i - 1][1]) : 0), 0));
    const lk = el._lk || (el._lk = { kim: el.querySelector('i'), chu: el.querySelector('span').appendChild(document.createTextNode('')) }), nay = performance.now();
    if (lk.g === undefined || Math.abs(((g - lk.g + 540) % 360) - 180) >= 4) { lk.g = g; lk.kim.style.transform = `rotate(${g}deg)`; } /* kim có transition .25s: lệch dưới 4 độ thì chưa quay */
    if (lk.id !== c.id || (lk.m !== m && nay - lk.luc > 400)) { lk.id = c.id; lk.m = m; lk.luc = nay; lk.chu.data = `${(P[c.phong] && P[c.phong].ten) || c.nhan || ''} · ${m} m`; } /* đổi chữ là phải dàn trang: nhiều nhất 2–3 lần mỗi giây */
  }
  const ghim = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : (a + b) / 2);
  function dat() { if (!Number.isFinite(S.x) || !Number.isFinite(S.y)) { S.x = KHU[S.khu].vao[0]; S.y = KHU[S.khu].vao[1]; } if (!ba()) S.em.style.cssText = choEm(S.x, S.y); may(); ganDay(); }
  /** Đi tới (x, y), tới nơi thì gọi xong(). Máy đặt giảm chuyển động: tới luôn. */
  function di(x, y, xong, cham) {
    if (!S.sc && !co()) return;
    dong();
    S.phim = null; S.daDi = true;
    S.dich = { x: ghim(x, 24, W - 24), y: MB() || S.quaCong ? y : ghim(y, Y0, Y1), xong };
    if (M3C()) tranh3(S.dich, 8);
    raCho3(); const ds = MB() && !S.quaCong ? duong3(S.dich.x, S.dich.y) : null;
    if (ds) { S.dich.x = ds[0][0]; S.dich.y = ds[0][1]; S.dich.sau = ds.slice(1); }
    const cuoi = ds ? { x: ds[ds.length - 1][0], y: ds[ds.length - 1][1] } : S.dich;
    S.dich.nhanh = Math.hypot(cuoi.x - S.x, cuoi.y - S.y) > 430; // đường xa thì em chạy
    if (S.ban) banDo(false);
    if (reduced()) { S.x = cuoi.x; S.y = cuoi.y; dat(); S.dich = null; if (xong) xong(); return; }
    dauCham(cham ? cuoi : null);
    chay();
  }
  /** 3D: đi bộ tới nút den của mặt bằng (qua bậc, hiên, cửa) rồi gọi xong(). Không có mặt bằng hoặc không có đường: trả false. */
  function diDuong(den, xong) {
    const M = MB(), E = global.EduSan3D, d = M && M.duongTu(E.X(S.x), E.Z(S.y), den);
    if (!d || d.length < 2) return false;
    const cuoi = M.veNg(...d[d.length - 1]);
    di(cuoi[0], cuoi[1], xong);
    if (S.dich) S.dich.nhanh = false;
    return true;
  }
  /** 3D: vào phòng bằng chân: lên bậc, đi hiên, qua cửa kính, vào tới lối đi trong phòng; máy quay theo vào (s3-may.js), không mờ màn hình. */
  function vaoBo(c, tq) {
    const id = c.phong, me = S;
    dong();
    const ok = diDuong('trong_' + id, () => { if (S !== me) return; if (tq) { trongTq(id); return; } setTimeout(() => { if (S !== me || A.role() !== 'san') return; S.x = c.x; S.y = c.y; /* lúc ra, em đứng trước cửa phòng vừa vào */ vaoNgay(id); }, reduced() ? 0 : 260); });
    if (!ok) vao(id);
  }
  /* ── G3: phòng là một phần của sân 3D. Lần đầu vào thì máy quay nhìn quanh phòng ngay trong cảnh (chữ của EduArenaTqCore.chuong),
     xong trả quyền đi lại tại chỗ; trong phòng có thẻ tên phòng (góc dưới trái), hàng nút các phòng cùng dãy (dưới giữa),
     và vật để bấm mở việc của phòng: ngồi vào máy, mở Sổ tay, xem bản đồ, nhập mã phòng. ── */
  const VAT = { tin: ['Ngồi vào máy', .65, -5.0, 1.15], tv: ['Mở Sổ tay câu sai', -.9, -6.3, 1.6], tt: ['Xem bản đồ Hành trình', -1.5, -6.6, 1.9], lop: ['Nhập mã phòng', -.9, -6.6, 1.7] }; /* [nhãn, x so với tâm phòng, z, cao] (mét): vật nằm trước mặt máy quay khi em đứng ở lối đi */
  /** Góc máy nhìn quanh phòng: [chỗ đặt máy, chỗ nhìn] (mét, theo tâm phòng x): cả phòng, dãy bàn, tường sau, nhìn ra cửa, chỗ của em. */
  const gocTrong = (x, ex) => [[[x + 2.3, 2.45, -2.8], [x - 1.4, 1.0, -6.3]], [[x + 1.1, 1.65, -3.0], [x - 1.9, 1.05, -4.4]], [[x - .2, 1.75, -3.3], [x - .9, 1.45, -6.8]], [[x + 2.3, 1.6, -6.0], [x - .6, 1.1, -3.4]], [[ex + .35, 1.8, -2.78], [ex - .6, 1.2, -5.4]]];
  function trongTq(id) {
    const TC = global.EduArenaTqCore, E = global.EduSan3D;
    if (!TC || !M3C() || !M3.choiBay || S.bay) return;
    const ds = TC.chuong(id, TQ && TQ.ctx ? TQ.ctx(id, 'vao') : {}), x = E.X(PH[id].x), G = gocTrong(x, E.X(S.x)), fps = 24, vi = [], nhin = [], goc = [], chuong = [];
    const lam = (a, b, n) => { for (let k = 1; k <= n; k++) { const u = k / n, m = u * u * (3 - 2 * u); vi.push(a[0].map((v, j) => +(v + (b[0][j] - v) * m).toFixed(3))); nhin.push(a[1].map((v, j) => +(v + (b[1][j] - v) * m).toFixed(3))); goc.push(54); } };
    let cu = G[0]; vi.push(cu[0]); nhin.push(cu[1]); goc.push(54);
    ds.forEach((c, i) => { const g = G[i === ds.length - 1 ? 4 : Math.min(i, 3)]; if (i) lam(cu, g, 34); const tu = vi.length - 1; lam(g, g, 76); chuong.push({ id: 'c' + i, tu, den: vi.length - 1 }); cu = g; });
    const me = S; dong(); S.bay = true; box.classList.add('is-bay');
    S.khung.insertAdjacentHTML('beforeend', `<div class="sn-tq" role="region" aria-label="Tham quan ${esc(P[id].ten)}">
      <button type="button" class="sn-tq-bo" data-tq-bo>Bỏ qua <kbd>Esc</kbd></button>
      <div class="sn-tq-the" aria-live="polite"><b></b><span></span></div>
      <div class="sn-tq-chang">${ds.map((c, i) => `<button type="button" data-tq-i="${i}">${esc(c.nhan)}</button>`).join('')}</div></div>`);
    const el = S.khung.querySelector('.sn-tq');
    M3.choiBay({ fps, chuong, vi, nhin, goc }, {
      yen: reduced(),
      chang: (i) => { const c = ds[i]; el.querySelector('.sn-tq-the b').textContent = c.ten; el.querySelector('.sn-tq-the span').textContent = c.chu.replace(/Bấm Vào [^.]*\./, 'Bấm nút dưới tên phòng để vào việc.'); el.querySelectorAll('[data-tq-i]').forEach((b) => b.setAttribute('aria-current', String(+b.dataset.tqI === i))); },
      xong: () => { const p = A.profile(); p.tqXem = Object.assign({}, p.tqXem, { [id]: 1 }); A.save(); el.remove(); box.classList.remove('is-bay'); if (S === me) { S.bay = false; S.phongNay = null; S.khung.focus({ preventScroll: true }); } },
    });
  }
  /** Chỗ bấm trong phòng (chỉ cảnh 3D, sân trong): đứng ở lối đi cạnh vật, Enter hoặc bấm nhãn là mở việc của phòng. */
  /* G7: phòng khu sau: vật để bấm và trò chơi của phòng (trận đấu như ở Hành trình, js/arena/arena-mini.js, 0 Firebase). */
  const SAU_PH = {
    mang: { vat: ['Mở tủ máy chủ', -.45, -14.1, 1.45], tro: 'pz-defense', trang: 'pz-defense.html', muc: 'Giữ máy chủ an toàn trước mã độc: mỗi câu đúng dựng thêm một lớp lá chắn.', nut: 'Phòng thủ dữ liệu' },
    dt: { vat: ['Xem bảng manh mối', 0, -14.8, 1.7], tro: 'cyber-detective', trang: 'cyber-detective.html', muc: 'Lần theo dấu vết thư lừa đảo, tìm ra kẻ giả danh bằng kiến thức an toàn thông tin.', nut: 'Thám tử mạng' },
  };
  function moSau(id) {
    const v = SAU_PH[id], R = global.EduArenaRpgCore, cs = R && R.chiSo(A.profile()).phong;
    if (!v || !cs || !cs[id] || !cs[id].mo) return;
    dong(); A.sfx('click');
    if (global.EduArenaMini) global.EduArenaMini.openVs(v.tro); else location.href = v.trang;
  }
  function choTrong() {
    if (!ba() || !global.EduMatBang) return [];
    const M = global.EduMatBang, R = global.EduArenaRpgCore, cs = R && R.chiSo(A.profile()).phong;
    const sau = Object.keys(SAU_PH).filter((id) => cs && cs[id] && cs[id].mo).map((id) => { const v = SAU_PH[id].vat, n = M.NUT['trong_' + id], g = M.veNg(n[0], n[1]), b = M.veNg(M.PHONG[id].tam + v[1], v[2]); return { id: 'vat_' + id, trong: id, x: g[0], y: g[1], bx: b[0], vy: b[1], vcao: v[3], nhan: v[0], chu: v[0], di: () => moSau(id) }; });
    return sau.concat(Object.keys(VAT).map((id) => { const n = M.NUT['trong_' + id], g = M.veNg(n[0], n[1]), v = M.veNg(M.PHONG[id].tam + VAT[id][1], VAT[id][2]); return { id: 'vat_' + id, trong: id, x: g[0], y: g[1], bx: v[0], vy: v[1], vcao: VAT[id][3], nhan: VAT[id][0], chu: VAT[id][0], di: () => raVao(id) }; }));
  }
  /** G5: vật của việc phụ em đã nhận. 3D: đặt trong phòng (hiện khi máy quay vào phòng); tranh vẽ: đặt trước cửa phòng. */
  function choPhu() {
    const D = NV && nvd(); if (!D) return [];
    const p = A.profile(), M = ba() && global.EduMatBang;
    return Object.keys(D.phu).filter((id) => NV.dangLam(p, id) && phuMo(p, D.phu[id].phong)).map((id) => {
      const v = D.phu[id], ph = v.phong, o = { id: 'phu_' + id, nhan: v.vat[0], chu: v.vat[0], di: () => lamPhu(id) };
      if (M) { /* chỗ đứng riêng: bước từ lối đi về phía vật (chỗ đi được gần vật nhất), để nhãn và phím Enter không trùng vật chính của phòng */
        const n = M.NUT['trong_' + ph], vx = M.PHONG[ph].tam + v.vat[1], vz = v.vat[2], mo = Object.assign({}, S && S.mo, { [ph]: true });
        const t = [.7, .55, .4].find((k) => M.diDuoc(n[0] + (vx - n[0]) * k, n[1] + (vz - n[1]) * k, mo)), d = t ? [n[0] + (vx - n[0]) * t, n[1] + (vz - n[1]) * t] : n;
        const g = M.veNg(d[0], d[1]), b = M.veNg(vx, vz); return Object.assign(o, { trong: ph, x: g[0], y: g[1], bx: b[0], vy: b[1], vcao: v.vat[3] }); }
      const c = KHU.san.cho.find((x) => x.id === ph); return Object.assign(o, { x: c.x + 34, y: c.y + 8 });
    });
  }
  /** Phòng của việc phụ đã mở chưa: dãy phòng theo số trận (BC), phòng khu sau theo nhánh kỹ năng và chỉ có ở cảnh 3D (tranh vẽ không có khu sau). */
  function phuMo(p, ph) {
    if (!SAU_PH[ph]) return BC.daMo(p, ph);
    const R = global.EduArenaRpgCore, cs = R && R.chiSo(p).phong;
    return !!(ba() && global.EduMatBang && cs && cs[ph] && cs[ph].mo);
  }
  /** Làm việc phụ: không có câu hỏi thì xong ngay; có câu hỏi thì trả lời đúng hết (sai thì đọc lời giải rồi thử lại). */
  function lamPhu(id) {
    const D = nvd(), v = D && D.phu[id], p = A.profile();
    if (!v || !NV.dangLam(p, id)) return;
    const xongPhu = (dung) => {
      const xu = NV.xong(p, id, D); if (dung && global.EduArenaRpgCore) global.EduArenaRpgCore.cong(p, dung);
      A.save(); A.refreshWallet(); A.sfx('win'); A.toast(xu ? v.xong : v.xong.replace(/,[^,]*xu\.?$/, '.'));
      const el = box.querySelector(`[data-cho="phu_${id}"]`); if (el) el.remove(); S.cho = S.cho.filter((c) => c.id !== 'phu_' + id);
      if (global.EduArenaRpg) global.EduArenaRpg.bao(true);
    };
    if (!v.cau || !v.cau.length) { xongPhu(0); return; }
    const d = hop('arPhu', v.ten), ruot = d.querySelector('.sn-ruot'); $('arPhuT').textContent = v.ten;
    let i = 0, dau = 0, lanDau = true;
    const cau = () => {
      const q = v.cau[i];
      ruot.innerHTML = `<p class="sn-note">Câu ${i + 1} trên ${v.cau.length}</p><p class="sn-cau">${esc(q.hoi)}</p><div class="sn-chon">${q.chon.map((x, k) => `<button type="button" data-k="${k}">${esc(x)}</button>`).join('')}</div><p class="sn-note" role="status"></p>`;
      ruot.querySelector('.sn-chon').onclick = (e) => {
        const b = e.target.closest('[data-k]'); if (!b || b.disabled) return;
        const dung = +b.dataset.k === q.dung;
        ruot.querySelectorAll('[data-k]').forEach((x, k) => { x.disabled = true; if (k === q.dung && dung) x.className = 'is-dung'; else if (x === b && !dung) x.className = 'is-sai'; });
        A.sfx(dung ? 'correct' : 'wrong'); if (dung && lanDau) dau++;
        ruot.querySelector('[role="status"]').textContent = (dung ? 'Đúng rồi. ' : 'Chưa đúng. ') + (q.giai || '');
        const het = dung && i === v.cau.length - 1;
        ruot.insertAdjacentHTML('beforeend', `<div class="sn-nut"><button type="button" class="ar-btn ar-btn-play" data-tiep>${het ? 'Xong, báo thầy' : dung ? 'Câu tiếp' : 'Thử lại'}</button></div>`);
        const t = ruot.querySelector('[data-tiep]'); t.focus();
        t.onclick = () => { if (het) { d.close(); xongPhu(dau); return; } if (dung) { i++; lanDau = true; } else lanDau = false; cau(); };
      };
      ruot.querySelector('[data-k]').focus();
    };
    cau(); mo(d);
  }
  /** G5: thầy cô kể chuyện cho việc chính (nếu việc đó do người này kể), không thì giao việc phụ. Trả true nếu đã nói. */
  function keChuyen(a, chu0) {
    const D = NV && nvd(); if (!D) return false;
    const p = A.profile(), nv = S.nv, k = NV.ke(D, nv, p), them = a.id === 'tt1' ? thuThu('') : a.id === 'thay' ? boVuaRoi() : ''; /* lời kể nối thêm tin có ích sẵn có, không thay */
    const diNgay = () => { dong(); if (nv.phong) diToi(nv.phong); };
    if (k && k.ai === a.id && nv.phong) {
      const nut = (ds) => ds.map(([t, l]) => [t, l === 'di' ? diNgay : l === 'dong' ? dong : l === 'them' ? () => noi(a.id, k.them, [[`Vào ${P[nv.phong].ten}`, diNgay], ['Để sau', dong]])
        : () => { const kk = NV.ghi(p, l); A.save(); noi(a.id, k.dap[kk] || k.chu, [[`Vào ${P[nv.phong].ten}`, diNgay], ['Để sau', dong]]); }]);
      noi(a.id, k.chu + (them ? ' ' + them.trim() : ''), nut(k.chon)); return true;
    }
    const v = NV.phuCua(D, p, a.id, (ph) => phuMo(p, ph));
    if (v && !NV.dangLam(p, v.id)) {
      noi(a.id, (chu0 ? chu0 + ' ' : '') + v.loi, [['Em giúp ạ', () => { NV.nhan(p, v.id); A.save(); dong(); A.toast(v.nho); if (choPhu().some((c) => !S.cho.some((x) => x.id === c.id))) ve(S.khu, true); /* vẽ lại để hiện vật cần tìm */ }], ['Để sau', dong]]);
      return true;
    }
    return false;
  }
  /** Mở việc của phòng từ trong phòng: lúc ra, em đứng trước cửa phòng đó. */
  function raVao(id) { const c = S.cho.find((x) => x.id === id); if (c) { S.x = c.x; S.y = c.y; } vaoNgay(id); }
  const hoa = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  /* ── G7: thầy cô đi lại. Từ chỗ đứng theo buổi (G5) đi theo đường của mặt bằng ra từng chỗ trong data/nhiem-vu/*.json diLai
     (trước cửa phòng mình, cột cờ), đứng một lúc rồi về. Em đến gần (dưới 2 m) hoặc nói chuyện thì dừng, quay sang em; em đi khỏi
     thì đi tiếp. Tranh vẽ: đi ngang tới đúng chỗ đó trên dải sân (diToiX). Máy giảm chuyển động, đang tham quan, mở Bản đồ: đứng yên. ── */
  const DL_O = [5000, 8000], DL_NHA = [8000, 16000], ngauMs = (r) => r[0] + Math.random() * (r[1] - r[0]);
  function diLaiBat() {
    const me = S; me.dl = null;
    const D = NV && nvd(); if (!D || reduced()) return;
    const ds = NV.diLai(D); me.dl = {};
    KHU.san.ai.forEach((a) => { if (ds[a.id]) { me.dl[a.id] = { a, dich: ds[a.id], i: 0, tt: 'nha', nha: [a.x, a.y], hen: 0, di: null }; dlHen(me, a.id, ngauMs([3000, 12000])); } });
  }
  function dlHen(me, id, ms) { const w = me.dl && me.dl[id]; if (!w) return; clearTimeout(w.hen); w.hen = setTimeout(() => dlBuoc(me, id), ms); }
  const dlSong = (me) => S === me && me.khung && me.khung.isConnected && A.role() === 'san';
  function dlBuoc(me, id) {
    if (!dlSong(me)) return;
    const w = me.dl[id], a = w.a, ban = me.bay || document.hidden || (me.loi && !me.loi.hidden && me.loiAi === id);
    const dangDi = Object.keys(me.dl).filter((k) => k !== id && me.dl[k].tt !== 'nha').length; /* mỗi lúc nhiều nhất 2 người rời chỗ */
    if (ban || (ba() && !M3C()) || (w.tt === 'nha' && dangDi >= 2)) { dlHen(me, id, ban ? 3000 : ngauMs([5000, 11000])); return; }
    const veNha = w.tt === 'o', nut = w.dich[w.i % w.dich.length], xong = () => {
      if (!dlSong(me)) return;
      if (veNha) { w.tt = 'nha'; a.x = w.nha[0]; a.y = w.nha[1]; a.dx = 0; if (M3C()) M3.thoiNhin(id); w.i++; dlHen(me, id, ngauMs(DL_NHA)); } else { w.tt = 'o'; dlHen(me, id, ngauMs(DL_O)); }
      ganDay();
    };
    if (M3C()) {
      const M = global.EduMatBang, E = global.EduSan3D; if (!M) { dlHen(me, id, 3000); return; }
      if (!veNha) { const d = M.duongTu(E.X(w.nha[0]), E.Z(w.nha[1]), nut); if (!d || d.length < 2) { w.i++; dlHen(me, id, ngauMs(DL_NHA)); return; } w.di = d; }
      const ds = veNha ? w.di.slice(0, -1).reverse() : w.di.slice(1);
      w.tt = veNha ? 've' : 'ra'; if (!M3.diDuong(id, ds, xong)) { w.tt = veNha ? 'o' : 'nha'; dlHen(me, id, 3000); }
      return;
    }
    const M = global.EduMatBang, x = veNha ? w.nha[0] : M ? M.veNg(M.NUT[nut][0], 0)[0] : w.nha[0];
    w.tt = veNha ? 've' : 'ra'; diToiX(id, x, () => { if (veNha) a.dx = 0; xong(); });
  }
  /** Mỗi khung (3D): người đang đi thì nhãn, chỗ bấm theo người; em đến gần hoặc đang nói chuyện thì dừng lại, quay sang em. */
  function diLaiKhung() {
    const E = global.EduSan3D, M = global.EduMatBang; if (!M || !M3C()) return;
    const ex = E.X(S.x), ez = E.Z(S.y);
    Object.keys(S.dl).forEach((id) => {
      const w = S.dl[id]; if (w.tt !== 'ra' && w.tt !== 've') return;
      const v = M3.viTriNv(id); if (!v || !v[2]) return;
      const g = M.veNg(v[0], v[1]); w.a.x = g[0]; w.a.y = g[1]; w.a.dx = 0;
      const dung = Math.hypot(v[0] - ex, v[1] - ez) < 2 || (S.loi && !S.loi.hidden && S.loiAi === id) || !!S.bay;
      if (dung !== !!w.dung) { w.dung = dung; M3.dungDi(id, dung); if (dung && !S.bay) M3.nhinEm(id); }
    });
  }
  const NUT_RA = '<button type="button" class="ar-btn ar-btn-ghost" data-ra-san>Ra sân <kbd>R</kbd></button>';
  /** Ra khỏi phòng đang đứng: em tự đi qua cửa ra sân, máy quay về sau lưng em. */
  function raSan() { const id = S && S.phongNay; if (!id || S.bay || !M3C()) return false; A.sfx('click'); dong(); S.phim = null; diDuong(SAU_PH[id] ? 'sau' : 'chan_' + id, null); return true; }
  /** Thẻ tên phòng + hàng nút các phòng cùng dãy, hiện khi máy quay đang ở trong phòng (s3-may.js đặt M3.phong). */
  function hudPhong(id) {
    const h = S && S.dat && S.khung.querySelector('.sn-dangphong'); if (!h) return;
    if (id && SAU_PH[id] && !S.bay) { /* G7: phòng khu sau */
      const R = global.EduArenaRpgCore, cs = R ? R.chiSo(A.profile()).phong : {}, M = global.EduMatBang;
      h.innerHTML = `<div class="sn-dangphong-the"><b>${esc(M.PHONG[id].ten)}</b><span>${esc(SAU_PH[id].muc)}</span><div class="sn-dangphong-nut"><button type="button" class="ar-btn ar-btn-play" data-vao-sau="${id}">${esc(SAU_PH[id].nut)}</button>${NUT_RA}</div></div>
      <nav class="sn-dangphong-day" aria-label="Các phòng khu sau">${Object.keys(SAU_PH).map((x) => { const mo = cs[x] && cs[x].mo; return `<button type="button" data-sang-sau="${x}"${x === id ? ' aria-current="true"' : ''}${mo ? '' : ` aria-disabled="true" title="Mở khi nhánh ${esc(cs[x] ? cs[x].ten : '')} đạt bậc ${cs[x] ? cs[x].can : ''}"`}>${esc(M.PHONG[x].ten)}${mo ? '' : ' (khoá)'}</button>`; }).join('')}<button type="button" data-sang-phong="tin">Về dãy phòng trước</button></nav>`;
      h.hidden = false; return;
    }
    if (!id || !PH[id] || S.bay) { h.hidden = true; return; }
    const p = A.profile(), TC = global.EduArenaTqCore, vaoChu = TC && TC.PHONG[id] ? TC.PHONG[id].vao : `Vào ${P[id].ten}`;
    h.innerHTML = `<div class="sn-dangphong-the"><b>${esc(P[id].ten)}</b><span>${esc(hoa(P[id].muc))}.</span><div class="sn-dangphong-nut"><button type="button" class="ar-btn ar-btn-play" data-vao-phong="${id}">${esc(vaoChu)}</button>${TQ && TQ.co(id) ? `<button type="button" class="ar-btn ar-btn-ghost" data-xem-phong="${id}">Nhìn quanh</button>` : ''}${NUT_RA}</div></div>
      <nav class="sn-dangphong-day" aria-label="Các phòng trong dãy">${['lop', 'tin', 'tv', 'tt'].map((x) => { const mo = BC.daMo(p, x); return `<button type="button" data-sang-phong="${x}"${x === id ? ' aria-current="true"' : ''}${mo ? '' : ` aria-disabled="true" title="Mở khi em luyện đủ ${P[x].mo} trận"`}>${esc(P[x].ten)}${mo ? '' : ' (khoá)'}</button>`; }).join('')}</nav>`;
    h.hidden = false;
  }
  /** 3D: đi bộ qua cổng sang khu kia: em đi tiếp qua khung cổng, sang khu mới em bước ra từ cổng bên đó; máy quay giữ hướng nhìn. */
  function quaCong(id, sau) {
    const me = S, ra = S.khu === 'san' ? [640, Y1 + 26] : [640, Y0 - 34];
    dong(); S.quaCong = false;
    /* tới trước cổng bằng đường thường (tránh tường, bồn cây), từ đó mới bước thẳng qua khung cổng */
    di(640, S.khu === 'san' ? Y1 : Y0, () => { if (S !== me) return; S.quaCong = true; di(ra[0], ra[1], () => {
      if (S !== me) return;
      ve(id);
      const k = KHU[id]; S.quaCong = true; S.x = 640; S.y = id === 'cong' ? Y0 - 30 : Y1 + 22; dat();
      di(k.vao[0], k.vao[1], () => { S.quaCong = false; const b = box.querySelector('.sn-khung'); if (b) b.focus({ preventScroll: true }); if (sau) sau(); });
    }); });
  }
  /** Không đi xuyên bồn cây, cột cờ, ghế đá (cảnh 3D): đẩy điểm p ra ngoài vòng. Trả về true nếu có chạm. */
  function tranh3(p, them) {
    const E = global.EduSan3D; let cham = false;
    for (const [cx, cz, r] of M3.C.D.can) {
      const dx = E.X(p.x) - cx, dz = E.Z(p.y) - cz, d = Math.hypot(dx, dz), R = r + .20 + (them || 0) / 400;
      if (d < R) { const k = d < .01 ? 0 : R / d; p.x = E.ngX(cx + dx * k); p.y = E.ngY(cz + (d < .01 ? R : dz * k)); cham = true; S.vat = [cx, cz]; }
    }
    if (!MB() && !S.quaCong) p.y = ghim(p.y, Y0, Y1); p.x = ghim(p.x, 24, W - 24);
    return cham;
  }
  /** Vòng sáng nhỏ trên mặt sân ở chỗ em vừa bấm (chỉ khi bấm ra sân), tới nơi thì tắt. */
  function dauCham(d) {
    if (ba()) { S.cham = d; return; }
    let m = S.dat.querySelector('.sn-cham');
    if (!d) { if (m) m.remove(); return; }
    if (m) m.remove();
    m = document.createElement('i'); m.className = 'sn-cham'; m.setAttribute('aria-hidden', 'true');
    m.style.cssText = `left:${d.x.toFixed(1)}px;top:${d.y.toFixed(1)}px;--s:${tiLe(d.y).toFixed(3)}`;
    S.dat.appendChild(m);
  }
  /** Vòng đi: vận tốc tăng dần khi bắt đầu, hãm dần khi gần tới (không giật, không trượt quá đích),
      chân tay đánh theo quãng đường thật đã đi (đi chậm thì bước chậm), quay mặt có chuyển tiếp, khung hình trôi mềm. */
  function chay() { S.em.classList.add('is-di'); vong(); }
  /** Vòng khung hình: em đi (khi có lớp is-di) và camera trôi; tự dừng khi em đứng yên và camera đã tới chỗ. */
  function vong() {
    if (!S || S.raf) return; // vòng đang chạy thì thôi
    let t0 = performance.now();
    const me = S;
    if (!Number.isFinite(me.vx) || !Number.isFinite(me.vy)) { me.vx = 0; me.vy = 0; }
    const buoc = (t) => {
      if (S !== me || !me.khung.isConnected || A.role() !== 'san' || box.hidden) { me.raf = 0; return; } /* không hỏi offsetParent: bắt trình duyệt dàn trang giữa khung hình */
      // Mốc rAF có thể SỚM hơn performance.now() lúc bắt đầu → dt âm. Âm + đứng đúng đích (xa = 0) từng cho 0/0 = NaN → em bị vẽ ở góc trái trên mái nhà.
      const dt = Math.max(0, Math.min(.05, (t - t0) / 1000)); t0 = Math.max(t0, t);
      const d = me.dich, dangDi = me.em.classList.contains('is-di');
      const ky = ba() ? KY : 1, vmx = ba() ? 172 : VMAX, vch = ba() ? 285 : VCHAY; // 3D: tốc độ theo mét thật, đi chéo vào trong không bị nhanh
      let tx = 0, ty = 0, toi = false; const x0 = me.x, y0 = me.y;
      if (me.quaCong && !d) { me.quaCong = false; me.y = ghim(me.y, Y0, Y1); } /* đang qua cổng mà em bấm phím: thôi qua, tường lại chắn như thường */
      if (dangDi) raCho3();
      if (d) {
        // đường nhiều chặng (qua bậc, hiên, cửa): gần tới điểm rẽ thì nhắm điểm sau luôn, không hãm lại ở góc
        if (d.sau && d.sau.length && Math.hypot(d.x - me.x, (d.y - me.y) * ky) < 14 && (!MB() || me.quaCong || Math.hypot(d.x - me.x, (d.y - me.y) * ky) < 3 || global.EduMatBang.thong(global.EduSan3D.X(me.x), global.EduSan3D.Z(me.y), global.EduSan3D.X(d.sau[0][0]), global.EduSan3D.Z(d.sau[0][1]), me.mo, null))) { const n = d.sau.shift(); d.x = n[0]; d.y = n[1]; }
        let con = 0; if (d.sau) d.sau.reduce((q, n) => { con += Math.hypot(n[0] - q[0], (n[1] - q[1]) * ky); return n; }, [d.x, d.y]);
        const dx = d.x - me.x, dy = (d.y - me.y) * ky, xa = Math.hypot(dx, dy), v = Math.hypot(me.vx, me.vy);
        if (xa <= Math.max(.6, v * dt) && !con) toi = true;
        else if (xa > .01) { const muon = Math.min(d.toc || (d.nhanh ? vch : vmx), /* toc: đi cùng nhịp với hàng rồng rắn */ Math.sqrt(2 * HAM * (xa + con))); tx = dx / xa * muon; ty = dy / xa * muon; }
      } else if (me.phim && (me.phim.x || me.phim.y)) {
        const h = huongMay(me.phim), n = Math.hypot(h.x, h.y), vm = (me.phim.chay ? vch : vmx) * (me.phim.luc || 1); tx = h.x / n * vm; ty = h.y / n * vm * (ba() ? 1 : .7);
      }
      if (toi) { me.x = d.x; me.y = d.y; me.vx = 0; me.vy = 0; }
      else if (dangDi) {
        // vận tốc tiến dần tới vận tốc mong muốn, mỗi khung hình đổi tối đa TANG·dt
        const ex = tx - me.vx, ey = ty - me.vy, lech = Math.hypot(ex, ey), q = TANG * dt;
        if (lech <= q) { me.vx = tx; me.vy = ty; } else { me.vx += ex / lech * q; me.vy += ey / lech * q; }
        const nx = me.x + me.vx * dt, ny = me.y + me.vy * dt / ky;
        if (me.quaCong) { me.x = nx; me.y = ny; } /* đi qua cổng: ra khỏi dải sân một đoạn rồi mới sang khu kia */
        else if (MB()) { const q = buoc3(me.x, me.y, ghim(nx, 24, W - 24), ny); me.x = q[0]; me.y = q[1]; }
        else { me.x = ghim(nx, 24, W - 24); me.y = ghim(ny, Y0, Y1); }
        if (me.x !== nx) me.vx = 0; if (me.y !== ny) me.vy = 0;
        if (M3C() && !me.quaCong) { const px = me.x, py = me.y; if (tranh3(me) && d && !MB()) me.x += (me.x < d.x ? 1 : -1) * 60 * dt; if (MB() && !dung3(me.x, me.y)) { me.x = px; me.y = py; } /* bồn cây đẩy em ra, nhưng không đẩy vào tường */
          if (d && dt > 0) { if (Math.hypot(me.x - x0, (me.y - y0) * ky) < 24 * dt) me.va = (me.va || 0) + dt; else me.va = Math.max(0, (me.va || 0) - dt * 2); if (me.va > .9) { me.va = 0; const ds = me.lai === d ? null : duong3(...(d.sau && d.sau.length ? d.sau[d.sau.length - 1] : [d.x, d.y])); me.lai = d; if (ds) { d.x = ds[0][0]; d.y = ds[0][1]; d.sau = ds.slice(1); } else { d.sau = null; d.x = me.x; d.y = me.y; } } } else me.va = 0; } /* kẹt gần một giây: tìm đường khác một lần, vẫn kẹt thì dừng tại chỗ; không nhảy xuyên tường */
          if (M3C() && !d && me.phim && me.vat) { /* đi bằng phím mà vướng bồn cây, rào: lách sang bên gần hơn rồi đi tiếp, không đứng kẹt */ const E = global.EduSan3D, h = huongMay(me.phim), ngang = Math.abs(h.x) >= Math.abs(h.y); if (ngang) { const q = buocLach(me.x, me.y, me.x, me.y + (E.Z(me.y) >= me.vat[1] ? 1 : -1) * 95 * dt / KY); me.x = q[0]; me.y = q[1]; } else { const q = buocLach(me.x, me.y, me.x + (E.X(me.x) >= me.vat[0] ? 1 : -1) * 95 * dt, me.y); me.x = q[0]; me.y = q[1]; } me.vat = null; } // chạm mép sân thì thôi trượt theo hướng đó
      }
      if (!Number.isFinite(me.x) || !Number.isFinite(me.y)) { me.x = KHU[me.khu].vao[0]; me.y = KHU[me.khu].vao[1]; me.vx = 0; me.vy = 0; } // chốt chặn cuối: không bao giờ vẽ em ngoài sân
      const v = Math.hypot(me.vx, me.vy), dung = toi || (!tx && !ty && v < 4);
      if (dangDi && ba()) { me.ph += v * dt / BUOC; ngo(); }
      else if (dangDi) {
        if (Math.abs(me.vx) > 18 && Math.sign(me.vx) !== me.huong) { me.huong = Math.sign(me.vx); me.em.querySelector('.sn-than').style.transform = me.huong < 0 ? 'scaleX(-1)' : ''; }
        // đi vào phía trong thì thấy lưng, quay ra hay rẽ ngang thì thấy mặt
        const lung = me.em.classList.contains('is-lung');
        if (!lung && me.vy < -40 && -me.vy > Math.abs(me.vx) * .9) me.em.classList.add('is-lung');
        else if (lung && (me.vy > 20 || Math.abs(me.vx) > -me.vy * 1.4 + 20)) me.em.classList.remove('is-lung');
        // chạy thì bước dài hơn (nhịp không tăng gấp rưỡi), bụi mỗi bước; đi thường thì bụi mỗi 2 bước
        const chayNhanh = v > VMAX * 1.08, nua = chayNhanh ? Math.PI : 2 * Math.PI, nhip0 = Math.floor(me.ph / nua);
        me.ph += v * dt / (chayNhanh ? BUOC * 1.25 : BUOC);
        if (v > 150 && Math.floor(me.ph / nua) > nhip0) bui(me.x - me.huong * 10, me.y + 1);
        const bien = dung ? 0 : Math.min(1.4, v / VMAX), sw = Math.sin(me.ph);
        me.em.style.setProperty('--w', (sw * 26 * Math.min(bien, 1.25)).toFixed(2) + 'deg');
        const cs = Math.cos(me.ph), nhac = (v) => (1 - .15 * Math.max(0, v) * Math.min(bien, 1)).toFixed(3);
        me.em.style.setProperty('--wt', (((v) => (v > 0 ? v * .42 : v))(Math.sin(me.ph - .35)) * 24 * Math.min(bien, 1.25)).toFixed(2) + 'deg'); /* đánh vào trong ít hơn ra ngoài: hai tay không chụm trước bụng */ me.em.style.setProperty('--cl', nhac(-cs)); me.em.style.setProperty('--cr', nhac(cs));
        /* người cao nhất lúc hai chân qua nhau, thấp nhất lúc hai chân dang rộng: như người thật */
        me.em.style.setProperty('--b', ((Math.abs(sw) * 1.2 - cs * cs * 2.6) * bien).toFixed(2) + 'px');
        // nghiêng người về phía trước theo tốc độ (chạy nghiêng nhiều hơn), về thẳng mềm khi dừng
        const ng = dung ? 0 : Math.min(9, Math.abs(me.vx) / VMAX * 5 + (chayNhanh ? 2.5 : 0));
        me.nghieng += (ng - me.nghieng) * Math.min(1, dt * 12);
        const hinh = me.em.querySelector('.sn-than > svg'); if (hinh) hinh.style.transform = Math.abs(me.nghieng) > .15 ? `rotate(${me.nghieng.toFixed(2)}deg)` : '';
        const z = me.em.style.zIndex;
        me.em.style.transform = `translate3d(${me.x.toFixed(2)}px,${me.y.toFixed(2)}px,0) translateY(-100%) scale(${tiLe(me.y).toFixed(4)})`; me.em.classList.toggle('is-day', me.y > 398);
        me.em.style.zIndex = Math.round(me.y);
        if (z !== me.em.style.zIndex) ngo();
      }
      if (dangDi && dung) {
        me.vx = 0; me.vy = 0; me.dich = null; me.nghieng = 0; me.em.classList.remove('is-di'); dauCham(null); ganDay();
        { const hinh = me.em.querySelector('.sn-than > svg'); if (hinh) hinh.style.transform = ''; }
        // dừng sau một quãng đi: người nhún nhẹ một nhịp (đặt chân xuống), không lặp
        if (me.ph > 6 && me.em.animate) { const h = me.em.querySelector('.sn-than svg'); if (h) h.animate([{ transform: 'none' }, { transform: 'scale(1.035, .955)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' }); }
        me.ph = 0;
        if (d && d.xong) { const xong = d.xong; d.xong = null; xong(); }
        if (S !== me) { me.raf = 0; return; }
      } else if (dangDi) ganDay();
      const troi = may(dt);
      if (!me.em.classList.contains('is-di') && !troi) { me.raf = 0; return; }
      me.raf = requestAnimationFrame(buoc);
    };
    S.raf = requestAnimationFrame(buoc);
  }
  // ── Đứng gần cửa hay người: hiện nút nhỏ trên đầu em, phím Enter là vào / hỏi chuyện ──
  /** Chỗ gần em nhất (cửa phòng, biển, thầy cô, các bạn) trong tầm với, hoặc null. */
  function ganNhat() {
    if (!S || !S.daDi || S.dich || (DS && DS.trongHang())) return null;
    const k = KHU[S.khu]; let tot = null, min = Infinity;
    S.cho.forEach((c) => { const dx = Math.abs(S.x - c.x), dy = Math.abs(S.y - c.y); if (dx < 60 && dy < 44 && dx + dy < min) { min = dx + dy; tot = { c }; } });
    k.ai.forEach((a) => { if (a.luot) return; /* đang đi ngang qua: không bật nút */ const dx = Math.abs(S.x - viTri(a)), dy = Math.abs(S.y - a.y) * 1.5; if (dx < 92 && dy < 60 && dx + dy < min) { min = dx + dy; tot = { a }; } });
    return tot;
  }
  const chuGan = (g) => g.c ? (g.c.phong ? `Vào ${P[g.c.phong] ? P[g.c.phong].ten : g.c.chu}` : g.c.nhan || g.c.chu) : g.a.do ? `${g.a.ten} đố em` : `Hỏi ${g.a.ten.replace(/^(Cô|Thầy|Bác)(?= )/, (m) => m.toLowerCase())}`;
  /** Bật nhãn của MỘT chỗ / người gần em nhất trong tầm 140 đơn vị (12/2026: trước bật hết, đứng giữa sân thì 4–5 nhãn chồng nhau);
      sat -1 là nhãn chỉ hiện trên Bản đồ (chỉ đổi lớp khi khác trước). */
  function nhanGan() {
    if (!S || !S.nhan) return;
    let gan = null, dMin = Infinity; const hang = DS && DS.trongHang(); /* đang trong hàng rồng rắn: cất nhãn */
    for (const n of S.nhan) { if (hang || (n.a && n.a.luot)) continue; const dx = Math.abs((n.a ? viTri(n.a) : n.x) - S.x), dy = Math.abs((n.a ? n.a.y : n.y) - S.y); if (dx < 140 && dy < (n.sat || 120)) { const d = Math.hypot(dx, dy * 1.4); if (d < dMin) { dMin = d; gan = n; } } }
    for (const n of S.nhan) { const g = n === gan; if (n.el._gan !== g) { n.el._gan = g; n.el.classList.toggle('is-gan', g); } }
  }
  function ganDay() {
    if (!S || !S.gan) return;
    nhanGan(); chaoEm(); chimSe();
    const g = S.loi && !S.loi.hidden ? null : ganNhat(), chu = g ? chuGan(g) : '';
    S.ganNay = g;
    // nút Enter đang chỉ đúng chỗ cần đến thì cất dấu "Đến đây" (một lời nhắc là đủ)
    const dichEl = S.toi && box.querySelector(`.sn-cho[data-cho="${S.toi}"]`); if (dichEl) dichEl.classList.toggle('is-toi', !!(g && g.c && g.c.id === S.toi));
    // sát mép tranh thì nút lệch vào trong (mũi nhọn vẫn chỉ đúng đầu em), không bị khung cắt
    const mep = g ? (S.x > W - 140 ? 'phai' : S.x < 140 ? 'trai' : '') : '';
    if (S.gan.dataset.mep !== mep) { S.gan.dataset.mep = mep; S.gan.className = 'sn-gan' + (mep ? ' is-' + mep : ''); }
    { const b = box.querySelector('[data-tay]'), v = chuViec(g), k = v + chu; if (b && b.dataset.k !== k) { b.dataset.k = k; b.firstElementChild.textContent = v; b.setAttribute('aria-label', chu || 'Vẫy tay chào'); b.classList.toggle('is-co', !!g); } }
    if (S.gan.dataset.chu === chu) return;
    S.gan.dataset.chu = chu;
    S.gan.hidden = !g; box.classList.toggle('co-gan', !!(g && g.c)); box.classList.toggle('mot-loi', !!(g && (S.hep || ba()))); /* khung hẹp, cảnh 3D: mỗi lúc một lời nhắc, nhãn khác không đè lên mặt em */ /* nút trên đầu em đã ghi tên chỗ này: cất nhãn của chỗ đó, khỏi hiện hai lần */
    if (g) S.gan.innerHTML = `<kbd>Enter</kbd>${esc(chu)}`;
  }
  function lamGan() {
    const g = S && S.ganNay;
    if (!g) return false;
    A.sfx('click');
    if (g.c) toi(g.c); else hoi(g.a);
    return true;
  }
  /** Thầy cô, các bạn đứng gần thì quay mặt về phía em. */
  function ngo() {
    KHU[S.khu].ai.forEach((a) => {
      if (a.ban || a.luot) return; // đang bận nói chuyện với bạn khác thì không quay
      const x = viTri(a);
      if (ba()) { if (M3C()) { const gan = Math.hypot(x - S.x, (a.y - S.y) * KY) < 130; if (gan) M3.nhinEm(a.id); else if (a.nhin) M3.thoiNhin(a.id); a.nhin = gan; } return; }
      const el = nguoiEl(a.id);
      if (el && Math.abs(x - S.x) < 220) el.querySelector('.sn-than').style.transform = S.x < x ? 'scaleX(-1)' : '';
    });
  }
  function sang(id, sau) {
    const xong = () => {
      ve(id); box.classList.remove('is-sang');
      if (!reduced()) { box.classList.add('is-den'); requestAnimationFrame(() => requestAnimationFrame(() => box.classList.remove('is-den'))); }
      const b = box.querySelector('.sn-khung'); if (b) b.focus({ preventScroll: true }); if (sau) sau();
    };
    if (reduced()) { xong(); return; }
    if (M3C() && (S.khu === 'san' || S.khu === 'cong') && KHU[id] && id !== S.khu) { quaCong(id, sau); return; } /* 3D: đi bộ qua cổng, không mờ màn hình */
    A.sfx('whoosh');
    tienVao(S.x, S.y - 40, xong);
  }

  // ── Lời thầy cô, các bạn: bóng chữ cạnh người nói, nằm trọn trong khung ──
  function noi(aiId, chu, nut) {
    const a = KHU[S.khu].ai.find((x) => x.id === aiId);
    if (!a) return;
    const L = S.loi;
    L.innerHTML = `<p><b>${esc(a.ten)}</b> ${esc(chu)}</p>${nut && nut.length ? `<div class="sn-loi-nut">${nut.map((n, i) => `<button type="button" class="ar-btn ${i ? 'ar-btn-ghost' : 'ar-btn-play'}" data-loi="${i}">${esc(n[0])}</button>`).join('')}</div>` : ''}<button type="button" class="sn-loi-x" data-loi="x" aria-label="Đóng">×</button>`;
    L.hidden = false;
    L._nut = nut || [];
    ganDay();
    S.em.classList.remove('is-lung'); // nói chuyện thì quay mặt lại
    S.loiAi = S.nhin = aiId; if (M3C()) { M3.dungDi(aiId, true); M3.nhinEm(aiId); M3.dien(aiId, 'noi', 3200); }
    /* lễ phép: lần đầu gặp thầy cô, cô bác trong buổi, em khoanh tay cúi chào (động tác dựng bằng Blender, có tệp mới làm) */
    if (a.lon && M3C() && M3.dienEm && !(S.daChao || (S.daChao = {}))[aiId] && global.EduSan3D && global.EduSan3D.dongBlender && global.EduSan3D.dongBlender().includes('chao')) { S.daChao[aiId] = 1; M3.dienEm('chao'); }
    datLoi();
    const f = L.querySelector('[data-loi="0"]') || L.querySelector('[data-loi]'); if (f) f.focus({ preventScroll: true });
  }
  /** Đặt bóng chữ cạnh người nói (gọi lại mỗi khung hình khi camera còn trôi, để bóng chữ bám theo người). */
  function datLoi() {
    const L = S && S.loi, el = L && !L.hidden && S.loiAi && box.querySelector(`[data-ai="${S.loiAi}"]`);
    if (!el) return;
    const k = S.khung.getBoundingClientRect(), r = el.getBoundingClientRect(), w = L.offsetWidth, h = L.offsetHeight;
    const thay = r.right > k.left && r.left < k.right;
    const cx = thay ? r.left + r.width / 2 - k.left : k.width / 2;
    const left = ghim(cx - w / 2, 8, k.width - w - 8);
    let top = thay ? r.top - k.top - h - 12 : 8, duoi = false;
    if (top < 6) { top = Math.min(k.height - h - 6, thay ? r.bottom - k.top - 30 : 8); duoi = true; }
    L.style.left = left + 'px'; L.style.top = Math.max(6, top) + 'px';
    L.style.setProperty('--mui', ghim(cx - left, 18, w - 18) + 'px');
    L.classList.toggle('is-duoi', duoi); L.classList.toggle('is-xa', !thay);
  }
  function dong() { if (S && S.loi && !S.loi.hidden) { S.loi.hidden = true; S.nhin = ''; S.loi._nut = []; ganDay(); } }
  const diToi = (id) => { const c = S.cho.find((x) => x.id === id); if (c) di(c.x, c.y, () => toi(c, true)); else moThang('san', id); };
  /** Người giao việc của khu (cô Tổng phụ trách trong sân, bác bảo vệ ở cổng) nhắc việc. */
  function giaoViec() {
    const nv = S.nv, a = KHU[S.khu].ai.find((x) => x.giao);
    if (!a) return;
    if (!nv.phong) { noi(a.id, nv.viec + (nhacXay() || dipSapToi()), S.khu === 'san' ? [['Vào Toà nhà học', () => { dong(); moToaNha('sanh'); }], ['Ở lại sân', dong]] : null); return; }
    const chu = S.khu === 'cong' ? `Chào cháu. ${nv.viec}` : `Chào em. ${nv.viec} Bấm nút dưới đây là vào phòng luôn, hoặc em tự đi theo ${MB() ? 'vệt chân trên sân, la bàn ở góc chỉ hướng' : 'vạch chấm vàng'}.`;
    noi(a.id, chu, [[`Vào ${P[nv.phong].ten}`, () => moThang('san', nv.phong)], ['Để em tự đi', dong]]);
  }
  /** Xong việc rồi thì cô Tổng phụ trách nhắc dịp lễ sắp tới (đọc lịch có sẵn, 0 mạng). */
  function dipSapToi() {
    try {
      const V = global.EduArenaVietCore, u = V && V.upcoming(undefined, 1)[0], t = u && V.byId(u.id);
      if (!t || !t.name || u.days > 45) return '';
      return ` Sắp tới là ${t.name}, còn ${u.days} ngày. Em vào Bảng tin xem lịch và sổ tem nhé.`;
    } catch (e) { return ''; }
  }
  /** Thầy Tin học nhắc bộ câu em vừa luyện (đọc hồ sơ trên máy). */
  function boVuaRoi() {
    const r = A.prefs && Array.isArray(A.prefs.recent) ? A.prefs.recent[0] : null;
    return r && r.label ? ` Bộ em luyện gần nhất là "${r.label}", vào đó bấm vào mục "Dùng gần đây" để chơi tiếp.` : '';
  }
  /** Cô thủ thư báo số câu trong Sổ tay đã đến hạn ôn (đọc localStorage, 0 Firebase). */
  function thuThu(mac) {
    const n = soOn();
    return n ? `Em có ${n} câu trong Sổ tay đến hạn ôn rồi. Vào Thư viện ôn ngay cho nhớ lâu nhé.` : mac;
  }
  function hoi(a) {
    if (M3C()) M3.nhinEm(a.id); else quayVe(a.id, S.x > viTri(a));
    if (DS && DS.hoi(a)) return; /* chuyện của Mia: đúng người đang chờ thì kể tiếp */
    if (a.giao) { if (!keChuyen(a, '')) giaoViec(); return; }
    let chu = a.noi;
    if (a.id === 'tt1') chu = thuThu(chu);
    if (a.id === 'thay') chu += boVuaRoi();
    if (a.id === 'bong' || a.id === 'minh') { const x = daXay(A.profile()); if (x.length) chu = `Sân mình có ${x.map((i) => thuong(XA[i].ten)).join(', ')} là nhờ em góp xu đấy. ` + chu; }
    if (a.phong && S.nv.phong && a.phong !== S.nv.phong) chu += ` Việc của em bây giờ ở ${P[S.nv.phong].ten}.`;
    if (!a.do && !a.cau && !a.tt && keChuyen(a, chu)) return; /* G5: lời kể của việc chính, hoặc nhờ việc phụ */
    noi(a.id, chu, a.id === 'mia' ? null : a.do ? [['Đố mình đi', () => { dong(); openDo(a.ten); }], a.id === 'lan' && DS ? ['Chơi ô ăn quan', () => DS.moOaq()] : null, ['Để sau', dong]].filter(Boolean) : a.cau ? [['Vào sân', () => { dong(); moCau(); }], ['Để sau', dong]] : a.tt ? [[{ ro: 'Ném bóng rổ', day: 'Nhảy dây', sut: 'Đá phạt đền', chay: 'Chạy cùng' }[a.tt], () => { dong(); moTT(a.tt); }], ['Để sau', dong]] : null);
  }
  /** Sân cầu lông 3D (js/arena/arena-cau.js); xong thì về lại chỗ cũ, xu và phòng mới mở hiện ra. */
  const veLai = () => { if (vePhongTN()) return; if (A.role() !== 'san' || !S || !S.khung) return; ve(S.khu, true); S.khung.focus({ preventScroll: true }); };
  function moCau() { const SC = global.EduArenaCau; if (SC) SC.mo({ xong: veLai }); }
  /** Bóng rổ, nhảy dây, sút phạt đền, chạy vượt rào (js/arena/arena-the-thao.js). */
  /** Toà nhà học 4 tầng (arena-toa-nha.js): nạp khi mở lần đầu, về lại đúng chỗ đang đứng. ph: mã phòng muốn tới, vd '3a'. */
  let tnTai = null;
  /** Em rời một phòng của toà nhà để làm việc ở đây (js/ve-phong.js), xong thì quay lại đúng phòng đó. */
  function choTN() { try { const x = JSON.parse(sessionStorage.getItem('ve_phong')); return x && Date.now() - x.luc < 3 * 3600e3 && /^[a-z0-9]{2,12}$/.test(x.id) ? x : null; } catch (e) { return null; } }
  function vePhongTN() { const x = choTN(); if (!x) return false; if (A.role() !== 'san') { A.setRole('san', true); } moToaNha(x.id, true); return true; }
  function moToaNha(ph, tiep) {
    if (!global.EduLazyLoad) return;
    if (!tnTai) {
      A.toast('Đang mở toà nhà'); if (!document.querySelector('link[href^="css/arena-toa-nha.css"]')) document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="css/arena-toa-nha.css">');
      tnTai = global.EduLazyLoad.loadScripts(['js/ve-phong.js', 'js/arena/arena-mach-core.js', 'js/arena/arena-toa-nha-core.js', 'js/arena/arena-toa-nha.js']);
    }
    tnTai.then(() => { if (document.querySelector('#arToaNha[open]')) return; global.EduArenaToaNha.mo({ phong: ph, tiep, xong: veLai }); }).catch((e) => { tnTai = null; console.warn('[Toà nhà]', e && e.message); A.toast('Chưa tải được toà nhà. Em kiểm tra mạng rồi bấm lại.'); });
  }
  function moTT(mon) { const TT = global.EduArenaTT; if (TT) TT.mo({ mon, xong: veLai }); }

  /** Em đã tới chỗ c. theoDuong: đi theo nút "Đưa em tới" (không hỏi lại). */
  /** thang: vào thẳng (nút Đi nhanh, Việc của em), không đi bộ; còn lại ở cảnh 3D em đi bộ theo đường vào tận trong phòng. */
  function toi(c, theoDuong, thang) {
    if (!c.phong) { c.di(); return; }
    const p = A.profile(), kq = theoDuong && BC.daMo(p, c.phong) ? 'vao' : BC.vaoPhong(p, c.phong, S.nv);
    if (kq === 'vao') {
      const tq = TQ && TQ.co(c.phong) && global.EduArenaTqCore.tuDong(c.phong, p);
      if (!thang && MB() && PH[c.phong]) { vaoBo(c, tq); return; } /* G3: lần đầu thì nhìn quanh phòng ngay trong cảnh, không mở trang tham quan riêng */
      if (S.khu === 'san' && c.x !== undefined) { S.x = c.x; S.y = c.y; } /* vào thẳng: lúc ra, em đứng trước cửa phòng vừa vào */
      if (tq) { dong(); thamQuan(c.phong, 'vao'); return; }
      vao(c.phong); return;
    }
    const a = KHU[S.khu].ai.find((x) => x.phong === c.phong) || KHU[S.khu].ai.find((x) => x.giao), T = S.nv.phong && P[S.nv.phong], ten = P[c.phong].ten;
    const den = T ? [`Vào ${T.ten}`, () => moThang('san', S.nv.phong)] : null;
    if (kq === 'khoa') {
      const xem = TQ && TQ.co(c.phong) ? ['Xem trước bên trong', () => { dong(); thamQuan(c.phong, 'khoa'); }] : null;
      noi(a.id, `${ten} mở khi em đã luyện ${P[c.phong].mo} trận ở Phòng Tin học, em đang có ${p.games || 0} trận. ${S.nv.viec}`, [den, xem, ['Ở lại sân', dong]].filter(Boolean));
    } else {
      noi(a.id, `Không sao, em đi nhầm phòng thôi. Đây là ${ten}, nơi ${P[c.phong].muc}. Việc của em bây giờ ở ${T.ten}.`, [den, [`Vẫn vào ${ten}`, () => vao(c.phong)]]);
    }
  }
  /** Tham quan phòng: kể chuyện 3D theo cuộn trang (js/arena/arena-tq.js). kieu 'vao' xong thì vào luôn, 'xem' / 'khoa' thì về chỗ cũ. */
  function thamQuan(id, kieu) {
    A.sfx('click');
    TQ.mo(id, { kieu, xong: (kq) => {
      if (kq === 'vao') vao(id);
      else if (A.role() === 'san' && S && S.khung) S.khung.focus({ preventScroll: true });
    } });
  }
  /** Mở đúng nội dung của phòng. */
  function vao(id) {
    dong();
    if (S && !S.dangVao) { S.dangVao = true; const me = S; tienVao(S.x, S.y - 60, () => { me.dangVao = false; vaoNgay(id); box.classList.remove('is-sang'); }); return; }
    vaoNgay(id);
  }
  function vaoNgay(id) {
    const p = A.profile();
    if (['tv', 'tt', 'bt'].includes(id) && !(p.sanDi && p.sanDi[id])) { p.sanDi = Object.assign({}, p.sanDi, { [id]: 1 }); A.save(); }
    if (id === 'tv' && (p.sanDi || {}).tvNgay !== A.today()) { p.sanDi = Object.assign({}, p.sanDi, { tvNgay: A.today() }); A.save(); } /* việc "Ôn câu sai" của hôm nay: đã vào Thư viện là xong */
    A.sfx('click');
    if (id === 'lop') goMode('student');
    else if (id === 'tin') goMode('solo');
    else if (id === 'tt') goMode('minigame');
    else if (id === 'bt') { $('arLichBtn').click(); ve(S.khu, true); }
    else if (id === 'tv') location.href = 'index.html?goc=sotay';
  }
  const goMode = (view) => { A.setRole(view, true); global.scrollTo(0, 0); };

  const trongSan = () => A.role() === 'san' && !$('arHome').hidden && !document.querySelector('dialog[open]');
  /** Vào lại sân (về từ một phòng): vẽ lại để phòng mới mở, nhiệm vụ mới hiện ra; em đứng ở chỗ cũ. */
  function hien() { if (A.role() !== 'san') return; try { sessionStorage.removeItem('ve_phong'); } catch (e) { /* máy chặn lưu */ } if (!S || !S.khung) ve('san'); else ve(S.khu, true); }
  /** Đổi đồ, đổi biệt danh → vẽ lại em; hết lượt đố thì đổi chữ trên nút. */
  function thay() {
    if (S && S.em && ba()) { if (M3C()) M3.em(myLook()); }
    else if (S && S.em) { const t = S.em.querySelector('.sn-than'), v = emSvg(); if (S.ve !== v) { S.ve = v; t.innerHTML = v; } const d = box.querySelector('.sn-do'); if (d) d.textContent = BC.doLeft(A.profile(), A.today()) ? 'Đố bạn' : 'Mai đố tiếp'; }
    document.querySelectorAll('[data-ban-em]').forEach((el) => { el.innerHTML = B.svg(myLook(), { tuoi: 1 }); el.dataset.anh3 = BC.pack(myLook()); if (el.parentElement) anh3(el.parentElement); });
  }
  // Tên phòng ở thanh đầu phòng (← Sân trường / tên phòng)
  const TEN_VAI = { student: 'Lớp học', solo: 'Phòng Tin học', minigame: 'Phòng Truyền thống · Hành trình IC3', teacher: 'Thầy cô mở phòng cho cả lớp' };
  // Đang ở trong phòng nào thì nút "Tham quan phòng" mở lại đúng phòng đó
  const PHONG_VAI = { student: 'lop', solo: 'tin', minigame: 'tt' };
  /** Thanh đầu phòng: tên phòng + MỘT dòng "Việc của em" cùng chuỗi việc với sân. Việc ở đây: nói rõ phải làm gì và thưởng gì;
      việc ở phòng khác: nút "Đi tới ..." đưa em ra sân và tự đi tới đúng cửa (không phải tự tìm đường). Lớp học và thầy cô: không nhắc việc. */
  function veTen() {
    const r = A.role(), t = $('arVeTen'); if (t) t.textContent = TEN_VAI[r] || '';
    const b = $('arVeTq'), id = PHONG_VAI[r]; if (b) b.hidden = !(TQ && id && TQ.co(id));
    const n = $('arVeTN'), tn = r !== 'san' && choTN(); if (n) { n.hidden = !tn; if (tn) n.textContent = `Về ${tn.ten}`; }
    const o = $('arVeNv'); if (!o) return;
    if (!id || id === 'lop' || $('arHome').classList.contains('is-invite')) { o.hidden = true; return; }
    const nv = nvNay(), day = nv.phong === id || (nv.cung || []).includes(id), ten = nv.phong && P[nv.phong] ? P[nv.phong].ten : '';
    const html = !nv.phong ? `<b class="is-xong">Xong việc</b>${buocHtml(nv)} <span>Em đã xong việc hôm nay. Chơi thêm ở phòng này hay về sân đều được.</span>`
      : day ? `<b>Việc của em ở đây</b>${buocHtml(nv)} <span>${esc(nv.viec)}</span>${tienHtml(nv)}`
      : `<b>Việc của em</b>${buocHtml(nv)} <span>${esc(nv.ngan)} ở ${esc(ten)}.</span> <button type="button" class="sn-dua" data-ve-di="${esc(nv.phong)}">Đi tới ${esc(ten)}</button>`;
    o.classList.toggle('is-day', day); o.classList.toggle('is-khac', !!nv.phong && !day);
    if (o.innerHTML !== html) o.innerHTML = html;
    o.hidden = false;
  }
  /** Từ thanh đầu phòng: ra sân rồi tự đi tới cửa phòng cần đến. */
  function raSanDiToi(id) {
    A.sfx('click'); A.setRole('san', true); global.scrollTo(0, 0);
    setTimeout(() => { if (S && A.role() === 'san') diNhanh('san', id); }, reduced() ? 0 : 350);
  }

  if (box) {
    box.addEventListener('click', (e) => {
      if (!S || !S.khung) return;
      const l = e.target.closest('[data-loi]');
      if (l) { const n = S.loi._nut[+l.dataset.loi]; if (n) n[1](); else dong(); return; }
      if (e.target.closest('.sn-loi')) return;
      if (e.target.closest('[data-tq-bo]')) { A.sfx('click'); thoiTq(); return; }
      const tqi = e.target.closest('[data-tq-i]');
      if (tqi) { A.sfx('click'); if (S.chieu) S.chieu.den(+tqi.dataset.tqI); else if (M3C()) M3.denChang(+tqi.dataset.tqI); return; }
      if (S.bay) return; /* đang tham quan: bấm vào cảnh không đi, không mở gì */
      { const v = e.target.closest('[data-vao-phong]'), xp = e.target.closest('[data-xem-phong]'), sp = e.target.closest('[data-sang-phong]');
        if (e.target.closest('[data-ra-san]')) { raSan(); return; }
        if (v) { A.sfx('click'); raVao(v.dataset.vaoPhong); return; }
        if (xp) { A.sfx('click'); trongTq(xp.dataset.xemPhong); return; }
        const vs = e.target.closest('[data-vao-sau]'), ss = e.target.closest('[data-sang-sau]'), ks = e.target.closest('[data-kb-sau]');
        if (vs) { moSau(vs.dataset.vaoSau); return; }
        if (ss) { A.sfx('click'); if (ss.getAttribute('aria-disabled') === 'true') { if (global.EduArenaRpg) global.EduArenaRpg.mo(); return; } if (ss.dataset.sangSau !== S.phongNay) diDuong('trong_' + ss.dataset.sangSau, null); return; }
        if (ks) { A.sfx('click'); sauVao(ks.dataset.kbSau); return; }
        if (sp) { A.sfx('click'); const id = sp.dataset.sangPhong; if (sp.getAttribute('aria-disabled') === 'true') { const c = S.cho.find((x) => x.id === id); if (c) toi(c); return; } if (id !== S.phongNay) diDuong('trong_' + id, null); return; } }
      const bb = e.target.closest('[data-bb]');
      if (bb) { A.sfx('click'); nhaVao(bb.dataset.bb); return; }
      if (e.target.closest('[data-toanha]')) { const t = e.target.closest('details'); if (t) t.open = false; A.sfx('click'); if (banMo) banDo(false); moToaNha(); return; }
      if (e.target.closest('[data-tq]')) { const t = e.target.closest('details'); if (t) t.open = false; A.sfx('click'); thamTruong(); return; }
      if (e.target.closest('[data-gv]')) { A.sfx('click'); goMode('teacher'); return; }
      if (e.target.closest('[data-dua]')) { A.sfx('click'); if (S.nv.phong) moThang('san', S.nv.phong); return; }
      if (e.target.closest('[data-doiten]')) { A.sfx('click'); suaTen(); return; }
      if (e.target.closest('[data-rpg]')) { A.sfx('click'); if (global.EduArenaRpg) global.EduArenaRpg.mo(); return; }
      const dn = e.target.closest('[data-di]');
      if (dn) { A.sfx('click'); const [k, id] = dn.dataset.di.split('.'); if (banMo) banDo(false); moThang(k, id); return; }
      if (e.target.closest('[data-tay]')) { if (!lamGan()) { A.sfx('click'); cuChi('vay'); } return; }
      if (e.target.closest('[data-tay-bat]')) { A.sfx('click'); tayTha(); nhoTay(!nhoTay()); ve(S.khu, true); return; }
      if (e.target.closest('[data-gan]')) { lamGan(); return; }
      if (e.target.closest('[data-3d]')) { A.sfx('click'); if (ba()) bo3(true); else { nho3('1'); tt3 = M3 ? 'co' : 'cho'; if (M3) M3.giu = true; ve(S.khu, true); } return; }
      if (e.target.closest('[data-bd]')) { A.sfx('click'); banDo(!banMo); return; }
      if (e.target.closest('[data-cc]')) { const t = e.target.closest('details'); if (t) t.open = false; cuChi('vay'); return; }
      if (!e.target.closest('.sn-khung')) return;
      if (!S.sc && !co()) return;
      const c = e.target.closest('[data-cho]'), q = e.target.closest('[data-do]'), ai = e.target.closest('[data-ai]');
      if (c) { const k = S.cho.find((x) => x.id === c.dataset.cho); A.sfx('click'); toi(k); return; } /* bấm vào cửa, quầy, sân chơi: vào luôn, không đi bộ tới */
      if (q) { const n = KHU[S.khu].ai.find((x) => x.do), nx = viTri(n); A.sfx('click'); if (DS) DS.giu(n.id, 9000); di(nx + (S.x < nx ? -62 : 62), n.y + 4, () => openDo(n.ten)); return; }
      if (ai) { const a = KHU[S.khu].ai.find((x) => x.id === ai.dataset.ai), ax = viTri(a); A.sfx('click'); if (DS) DS.giu(a.id, 9000); /* bạn đứng lại chờ em */ di(ax + (S.x < ax ? -66 : 66), a.y + 6, () => hoi(a)); return; }
      if (!S.loi.hidden) { dong(); return; }
      if (ba()) { if (!M3C()) return; const k = S.khung.getBoundingClientRect(), p = M3.dam(e.clientX - k.left, e.clientY - k.top); di(p.x, p.y, null, true); return; }
      const r = S.dat.getBoundingClientRect();
      di((e.clientX - r.left) / S.sc, (e.clientY - r.top) / S.sc, null, true);
    });
    // Kéo ngang trên cảnh 3D: xoay máy quay quanh em; kéo rồi thả thì không tính là bấm
    let keo = null, vuaKeo = false;
    box.addEventListener('pointerdown', (e) => { vuaKeo = false; if (M3C() && !(S && S.bay) && e.target.closest('.sn-khung') && !e.target.closest('.sn-loi') && !keo && (e.isPrimary || tay)) keo = { id: e.pointerId, x: e.clientX, g: M3.gocDich }; });
    // Phím ảo: ngón trái giữ đĩa để đi, ngón phải vẫn kéo cảnh để xoay hoặc bấm nút việc
    box.addEventListener('pointerdown', (e) => {
      const dia = e.target.closest('[data-dia]'); if (!dia || tay) return; e.preventDefault();
      const r = dia.getBoundingClientRect(); tay = { id: e.pointerId, x: r.left + r.width / 2, y: r.top + r.height / 2, R: r.width / 2 };
      dia.classList.add('is-giu'); const m = box.querySelector('.sn-tay-meo'); if (m) { m.remove(); quenTay(true); } tayDi(e.clientX, e.clientY);
    });
    global.addEventListener('pointermove', (e) => { if (tay && e.pointerId === tay.id) tayDi(e.clientX, e.clientY); });
    ['pointerup', 'pointercancel'].forEach((x) => global.addEventListener(x, (e) => { if (tay && e.pointerId === tay.id) tayTha(); }));
    global.addEventListener('blur', tayTha); document.addEventListener('visibilitychange', () => { if (document.hidden) tayTha(); });
    box.addEventListener('contextmenu', (e) => { if (e.target.closest('.sn-tay')) e.preventDefault(); }); /* giữ lâu: không bật bảng chọn của trình duyệt */
    global.addEventListener('pointermove', (e) => { if (!keo || !M3 || e.pointerId !== keo.id) return; const d = e.clientX - keo.x; if (Math.abs(d) > 8) { vuaKeo = M3.keo = true; } if (vuaKeo) M3.gocDich = keo.g - d * .0056; /* xoay đủ vòng, trong sân lẫn trong phòng */ });
    const tha = (e) => { if (keo && e.pointerId !== keo.id) return; keo = null; if (M3) M3.keo = false; };
    global.addEventListener('pointerup', tha); global.addEventListener('pointercancel', tha);
    box.addEventListener('click', (e) => { if (vuaKeo) { vuaKeo = false; if (e.target.closest('.sn-khung')) { e.stopPropagation(); e.preventDefault(); } } }, true);
    // Mũi tên hoặc W A S D (theo vị trí phím nên bàn phím gõ tiếng Việt vẫn đi được)
    const giu = new Set(), HUONG = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }, MUI = HUONG;
    const phimOf = (e) => (HUONG[e.key] ? e.key : /^Key[WASD]$/.test(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey ? e.code : '');
    let shift = false;
    const tinh = () => { S.phim = [...giu].reduce((a, k) => ({ x: a.x + MUI[k][0], y: a.y + MUI[k][1], chay: shift }), { x: 0, y: 0, chay: shift }); };
    document.addEventListener('keydown', (e) => {
      if (S && S.bay && trongSan()) { if (e.key === 'Escape') { e.preventDefault(); thoiTq(); } return; } /* đang tham quan: phím đi lại, M, 1, 2 tạm nghỉ */
      if (e.key === 'Escape' && S && S.loi && !S.loi.hidden) { dong(); S.khung.focus({ preventScroll: true }); return; }
      if (!S || !trongSan() || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.nodeName) || e.target.isContentEditable || e.target.closest('[role="tablist"]')) return;
      // Enter / Space khi đứng gần cửa hay người (trừ khi đang trỏ vào một nút: để nút tự chạy)
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !e.target.closest('button, a, [role="button"]') && S.ganNay) { e.preventDefault(); lamGan(); return; }
      if (e.key === 'Shift') { shift = true; if (S.phim) tinh(); return; }
      if (e.code === 'KeyC' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && global.EduArenaRpg) { e.preventDefault(); global.EduArenaRpg.mo(); return; }
      if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) { e.preventDefault(); banDo(!banMo); return; }
      if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && raSan()) { e.preventDefault(); return; }
      if (/^(Digit|Numpad)[12]$/.test(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) { e.preventDefault(); cuChi(e.code.endsWith('1') ? 'vay' : 'mung'); return; }
      const k = phimOf(e);
      if (!k) return;
      shift = e.shiftKey;
      if (banMo) banDo(false);
      if (!S.sc && !co()) return;
      e.preventDefault(); dong(); giu.add(k); S.dich = null; S.daDi = true; dauCham(null); tinh(); chay();
    });
    document.addEventListener('keyup', (e) => { if (e.key === 'Shift') { shift = false; if (S && S.phim) tinh(); return; } if ((giu.delete(e.key) | giu.delete(e.code)) && S) tinh(); });
    global.addEventListener('blur', () => { giu.clear(); shift = false; if (S) S.phim = null; });
    // Khung đổi cỡ (xoay máy, mở khi đang ẩn) → tính lại tỉ lệ; tránh em bị vẽ lệch ra ngoài sân
    if (global.ResizeObserver) new ResizeObserver(() => { if (S && S.khung && S.khung.clientWidth && S.khung.clientWidth !== S.cw) co(); }).observe(box);
    global.addEventListener('resize', () => { if (A.role() !== 'san') return; if (S && S.hep && S.khung && S.khung.clientWidth === S.cw && Math.abs(global.innerHeight - S.ih) < 160) return; /* thanh địa chỉ điện thoại ẩn hiện: giữ nguyên khung, không giật */ co(); });
    document.addEventListener('arena:role', () => { tayTha(); veTen(); hien(); });
    document.addEventListener('arena:vi', thay);
  }

  // ============================================================
  // HỘP THOẠI
  // ============================================================
  function hop(id, ten) {
    let d = $(id);
    if (d) return d;
    d = document.createElement('dialog');
    d.id = id; d.className = 'vn-pick sn-hop';
    d.setAttribute('aria-labelledby', id + 'T');
    d.innerHTML = `<div class="vn-pick-head"><h2 id="${id}T">${ten}</h2><button type="button" data-dong>Đóng</button></div><div class="sn-ruot"></div>`;
    document.body.appendChild(d);
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-dong]')) d.close(); });
    return d;
  }
  const mo = (d) => { if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); } };

  // ── Bạn đố em: 1 câu ngắn trong bộ câu em đang chọn; sai thì ghi vào Sổ tay để ôn lại ──
  let doGan = [];
  function openDo(ten) {
    const p = A.profile(), src = A.deckSource(), con = BC.doLeft(p, A.today());
    if (!con) { A.toast('Hôm nay em đã trả lời đủ 5 câu. Mai bạn đố tiếp.'); return false; }
    const ds = src.questions ? C.buildDeck(src.questions, A.rng, 0, ['choice']).filter(BC.doHop) : [];
    const q = ds.find((x) => !doGan.includes(x.text)) || ds[0];
    if (!q) { A.toast(src.questions ? 'Bộ câu này chưa có câu ngắn để đố.' : 'Đang tải câu hỏi, em thử lại sau vài giây.'); return false; }
    doGan = [q.text].concat(doGan).slice(0, 20);
    const d = hop('arDoBan', 'Bạn đố em');
    $('arDoBanT').textContent = `${ten} đố em`;
    const ruot = d.querySelector('.sn-ruot');
    ruot.innerHTML = `<p class="sn-cau">${esc(q.text).replace(/\s+—\s+(?=[^—]*$)/, '\n')}</p><div class="sn-chon">${q.options.map((x, i) => `<button type="button" data-k="${i}">${esc(x)}</button>`).join('')}</div>
      <p class="sn-note" role="status">Đúng được ${BC.DO_XU} xu. Hôm nay còn ${con} câu.</p>`;
    ruot.querySelector('.sn-chon').onclick = (e) => {
      const b = e.target.closest('[data-k]');
      if (!b || b.disabled) return;
      const dung = +b.dataset.k === q.correctIdx, xu = BC.doDone(p, A.today(), dung);
      ruot.querySelectorAll('[data-k]').forEach((x, i) => { x.disabled = true; if (i === q.correctIdx) x.className = 'is-dung'; else if (x === b) x.className = 'is-sai'; });
      let so = null;
      try { so = A.toBook(A.nickName(), [{ q, ok: dung, chosen: +b.dataset.k }], 'Sân trường · bạn đố'); } catch (err) { /* chưa có sổ tay thì thôi */ }
      A.save(); A.refreshWallet(); A.sfx(dung ? 'correct' : 'wrong');
      const het = !BC.doLeft(p, A.today());
      ruot.querySelector('.sn-note').innerHTML = `${dung ? `Đúng rồi. Em được ${xu} xu.` : `Chưa đúng. Đáp án là <b>${esc(q.options[q.correctIdx])}</b>.${so && so.added ? ' Câu này đã ghi vào Sổ tay câu sai.' : ''}`}${q.expl ? ` ${esc(q.expl)}` : ''}`;
      ruot.insertAdjacentHTML('beforeend', `<div class="sn-nut">${het ? '' : '<button type="button" class="ar-btn ar-btn-play" data-tiep>Câu khác</button>'}<button type="button" class="ar-btn ar-btn-ghost" data-dong>Đi chỗ khác</button></div>`);
      const t = ruot.querySelector('[data-tiep]');
      if (t) { t.onclick = () => openDo(ten); t.focus(); } else ruot.querySelector('[data-dong]').focus();
    };
    mo(d);
    ruot.querySelector('[data-k]').focus(); return true;
  }

  // ── Nhà thể chất: phòng chức năng gom 5 môn; bấm môn là vào trận luôn ──
  /* Hình môn tự vẽ, phẳng (Nhà thể chất): cầu, bóng rổ, dây, bóng đá, rào */
  const HINH_TC = {
    cau: '<circle cx="24" cy="34" r="7" fill="#f4efe2" stroke="#7a5a3a" stroke-width="2"/><path d="M18 31 12 10h24l-6 21z" fill="#fff" stroke="#2f6f9e" stroke-width="2" stroke-linejoin="round"/><path d="M20 30 17 11M24 30V10M28 30l3-19M14 18h20" stroke="#2f6f9e" stroke-width="1.6" fill="none"/>',
    ro: '<circle cx="24" cy="24" r="15" fill="#e07b2a" stroke="#7a3a12" stroke-width="2"/><path d="M9 24h30M24 9v30M13 13c6 5 6 17 0 22M35 13c-6 5-6 17 0 22" stroke="#7a3a12" stroke-width="1.8" fill="none"/>',
    day: '<path d="M12 14c0 30 24 30 24 0" fill="none" stroke="#c0392b" stroke-width="2.6" stroke-linecap="round"/><rect x="9" y="6" width="6" height="11" rx="2.5" fill="#2f6f9e"/><rect x="33" y="6" width="6" height="11" rx="2.5" fill="#2f6f9e"/>',
    sut: '<circle cx="24" cy="24" r="15" fill="#fff" stroke="#2a2e34" stroke-width="2"/><path d="m24 17 6.6 4.8-2.5 7.8h-8.2l-2.5-7.8z" fill="#2a2e34"/><path d="M24 17V9.5M30.6 21.8l7-2.6M28.1 29.6l4.4 6.2M19.9 29.6l-4.4 6.2M17.4 21.8l-7-2.6" stroke="#2a2e34" stroke-width="1.8"/>',
    chay: '<rect x="11" y="14" width="3.5" height="24" rx="1" fill="#5b6268"/><rect x="33.5" y="14" width="3.5" height="24" rx="1" fill="#5b6268"/><rect x="8" y="13" width="32" height="7" rx="1.5" fill="#fff" stroke="#2f6f9e" stroke-width="2"/><path d="M15 13v7M22 13v7M29 13v7M36 13v7" stroke="#2f6f9e" stroke-width="3"/><path d="M6 40h36" stroke="#9aa3ab" stroke-width="2"/>',
  };
  const MON_TC = [['cau', 'Cầu lông', 'Đúng thì em giao cầu', 'Trong sân'], ['ro', 'Bóng rổ', 'Đúng thì được ném 3 quả', 'Trong sân'], ['day', 'Nhảy dây', 'Đúng thì dây quay chậm hơn', 'Trong sân'],
    ['sut', 'Phạt đền', 'Đúng thì tâm ngắm vững hơn', 'Trong sân'], ['chay', 'Vượt rào', 'Đúng thì xuất phát nhanh', 'Trong sân']];
  function moNhaTC() {
    const d = hop('arNhaTC', 'Nhà thể chất'), p = A.profile(), tt = p.tt || {}, H = global.EduArenaHoc, lu = H && H.luotNay(A);
    const thanhTich = (id) => (id === 'cau' ? ((p.cau || {}).thang ? `Đã thắng ${p.cau.thang} trận` : 'Chưa đấu') : !tt[id] || !tt[id].tran ? 'Chưa chơi' : id === 'chay' ? `Về nhất ${tt[id].thang || 0} lần` : `Kỷ lục ${tt[id].ky || 0}${id === 'day' ? ' cái' : id === 'sut' ? ' bàn' : ' điểm'}`);
    d.querySelector('.sn-ruot').innerHTML = `<p class="ntc-lead">Mỗi lượt chơi bắt đầu bằng một câu hỏi trong bộ em đang chọn ở Phòng Tin học.${lu ? H.chuLuot(lu) : ''}</p>
      <div class="ntc-o">${MON_TC.map(([id, ten, chu]) => `<button type="button" data-mon-tc="${id}" ${lu && !lu.con ? 'disabled' : ''}><svg class="ntc-hinh" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${HINH_TC[id] || ''}</svg><b>${ten}</b><small>${chu}</small><em>${thanhTich(id)}</em></button>`).join('')}</div>
      <p class="ntc-thay"><span>Thay đồ thể thao trước khi ra sân?</span><button type="button" class="ar-btn ar-btn-ghost" data-thay>Vào Phòng thay đồ</button></p>`;
    if (!d.dataset.ok) {
      d.dataset.ok = '1';
      d.querySelector('.sn-ruot').addEventListener('click', (e) => { if (e.target.closest('[data-thay]')) { A.sfx('click'); d.close(); openTu(); return; } const b = e.target.closest('[data-mon-tc]'); if (!b || b.disabled) return; A.sfx('click'); d.close(); if (b.dataset.monTc === 'cau') moCau(); else moTT(b.dataset.monTc); });
      d.addEventListener('close', () => setTimeout(() => { if (!document.querySelector('dialog[open]')) vePhongTN(); }, 60)); /* từ Nhà thể thao tới mà không chọn môn: về lại đó */
    }
    mo(d); const f = d.querySelector('[data-mon-tc]:not(:disabled)') || d.querySelector('[data-dong]'); if (f) f.focus({ preventScroll: true });
  }
  // ── Biệt danh: ở Sân trường, ô nhập biệt danh trên đầu trang chỉ hiện khi em chưa có tên hoặc bấm nút tên ở thanh dưới ──
  let suaTenNay = false;
  const tenEm = () => { const i = $('arNick'); return i ? i.value.trim() : ''; }; /* A.nickName() trả 'Em' khi chưa đặt tên */
  function thuGonTen() { const h = document.querySelector('#arHome .ar-hero'); if (h) h.classList.toggle('is-gon', !!tenEm() && !suaTenNay); }
  function suaTen() { suaTenNay = true; thuGonTen(); global.scrollTo(0, 0); const i = $('arNick'); if (i) { i.focus(); i.select(); } }
  { const i = $('arNick'); if (i) i.addEventListener('change', () => { suaTenNay = false; thuGonTen(); const b = box && box.querySelector('[data-doiten]'); if (b) b.textContent = tenEm() || 'Đặt biệt danh'; }); }

  // ── Tủ đồ ──
  /* Góc phòng thay đồ vẽ phẳng sau người mẫu: tường gỗ, rèm sọc, giá treo áo, thảm, giày. Ảnh tĩnh, 0 mạng */
  const PHONG_TD = '<svg class="tu-phong" viewBox="0 0 264 272" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><rect width="264" height="272" fill="#efe3cc"/><path d="M22 0v170M44 0v170M66 0v170M88 0v170M110 0v170M132 0v170M154 0v170M176 0v170M198 0v170M220 0v170M242 0v170" stroke="#e5d4b6" stroke-width="5"/><rect y="166" width="264" height="68" fill="#c99a68"/><rect y="162" width="264" height="7" fill="#a8754a"/><path d="M24 169v65M58 169v65M92 169v65M126 169v65M160 169v65M194 169v65M228 169v65" stroke="#b5865a" stroke-width="2"/><rect y="232" width="264" height="40" fill="#b98a5c"/><rect y="232" width="264" height="4" fill="#8f6440"/><path d="M0 248h264M0 262h264M40 236v12M130 236v12M210 236v12M84 248v14M176 248v14M30 262v10M150 262v10M240 262v10" stroke="#a3764b" stroke-width="1.5"/><ellipse cx="132" cy="250" rx="80" ry="15" fill="#4f8fb8"/><ellipse cx="132" cy="250" rx="68" ry="10.500" fill="none" stroke="#fff6dc" stroke-width="2" stroke-dasharray="6 5"/><rect x="0" y="14" width="74" height="5" rx="2.500" fill="#6b5a44"/><circle cx="72" cy="16.500" r="4.500" fill="#6b5a44"/><path d="M0 19h58q-8 34 0 70t-6 66q-10 10-8 33H0z" fill="#f2c14f"/><path d="M12 19q-4 80 2 169M26 19q4 70-2 169M40 19q-6 60 4 120" stroke="#e0a43a" stroke-width="5" fill="none"/><path d="M0 140q30 6 50-6l4 10q-24 12-54 6z" fill="#c94a3a"/><rect x="178" y="78" width="90" height="5" rx="2.500" fill="#6b5a44"/><rect x="180" y="48" width="4" height="34" fill="#6b5a44"/><path d="M238 83v6l-11 8h22z" fill="none" stroke="#5b6670" stroke-width="2" stroke-linejoin="round"/><path d="M232 97l-12 8 4 11 6-3v32h28v-32l6 3 4-11-12-8q-6 5-12 0z" fill="#2f7fc4" stroke="#5b4030" stroke-width="1.500" stroke-linejoin="round"/><path d="M226 106v40M250 106v40" stroke="#fff" stroke-width="2"/><path d="M216 83v6l-11 8h22z" fill="none" stroke="#5b6670" stroke-width="2" stroke-linejoin="round"/><path d="M210 97l-12 8 4 11 6-3v32h28v-32l6 3 4-11-12-8q-6 5-12 0z" fill="#fdfdfb" stroke="#5b4030" stroke-width="1.500" stroke-linejoin="round"/><path d="M210 97l6 9 6-9" fill="#d63a2f"/><path d="M194 83v6l-11 8h22z" fill="none" stroke="#5b6670" stroke-width="2" stroke-linejoin="round"/><path d="M188 97l-12 8 4 11 6-3v32h28v-32l6 3 4-11-12-8q-6 5-12 0z" fill="#d0342a" stroke="#5b4030" stroke-width="1.500" stroke-linejoin="round"/><path d="M194 98v50" stroke="#a82820" stroke-width="1.500"/><path d="M202 238q0-7 6-7 4 0 5 3l9 2q4 1 4 5h-24z" fill="#fdfdfb" stroke="#5b4030" stroke-width="1.500"/><path d="M226 241q0-7 6-7 4 0 5 3l9 2q4 1 4 5h-24z" fill="#fdfdfb" stroke="#5b4030" stroke-width="1.500"/><path d="M207 236h5M231 239h5" stroke="#2f7fc4" stroke-width="1.500"/><circle cx="80" cy="96" r="3" fill="#6b5a44"/><path d="M68 110q0-14 12-14t12 14z" fill="#2f5f96" stroke="#5b4030" stroke-width="1.500"/><path d="M90 109q8 0 10 3h-12z" fill="#264f7e"/></svg>';
  // thu: { ngăn: mã } các món đang ướm thử mà chưa có, thử được nhiều ngăn cùng lúc rồi mua cả bộ.
  // p.boDo: 3 ô bộ đồ đã lưu (chuỗi BC.pack), bấm là mặc lại cả bộ. Chỉ lưu trên máy, 0 mạng.
  let ngan = 'toc', thu = {}, song3 = null, cv3 = null;
  const XEM = { toc: 'head', mat: 'head', dau: 'head', da: 'head' }, SO_BO = 3, XU_CAU = 3;
  const boDo = (p) => { const b = Array.isArray(p.boDo) ? p.boDo.slice(0, SO_BO) : []; while (b.length < SO_BO) b.push(''); return b.map((x) => (BC.valid(x) ? x : '')); };
  const dangThu = () => Object.keys(thu).filter((n) => thu[n]);
  function veTu() {
    const p = A.profile(), dang = myLook(), xem = Object.assign({}, dang, thu), ds = dangThu().map((n) => [n, BC.find(n, thu[n])]).filter((x) => x[1]);
    const tong = ds.reduce((a, x) => a + x[1][2], 0), thieu = Math.max(0, tong - (p.coins || 0)), lv = p.avatar && C.blookById(p.avatar);
    const coTat = BC.NGAN.reduce((a, n) => a + BC.KHO[n].items.filter(([id]) => BC.owns(p, n, id)).length, 0), tatCa = BC.NGAN.reduce((a, n) => a + BC.KHO[n].items.length, 0);
    const r = $('arTuDo').querySelector('.sn-ruot'), bo = boDo(p), kDang = BC.pack(dang);
    r.innerHTML = `<div class="tu">
      <div class="tu-em"><div class="tu-san">${PHONG_TD}<div class="tu-hinh">${song3 ? '' : B.svg(xem, KHOI)}</div>
          <div class="tu-dk" ${ba() ? '' : 'hidden'}><button type="button" data-xoay="-1" aria-label="Xoay sang trái">&lsaquo;</button><button type="button" data-vay>Vẫy tay</button><button type="button" data-xoay="1" aria-label="Xoay sang phải">&rsaquo;</button></div></div>
        <p class="tu-xu"><span><b>${p.coins || 0}</b> xu</span><span class="tu-bst">Bộ sưu tập <b>${coTat}/${tatCa}</b></span></p>
        ${ds.length ? `<div class="tu-gio"><p class="tu-gio-t">Đang thử ${ds.length} món</p><ul>${ds.map(([n, it]) => `<li><span>${esc(it[1])}</span><b>${it[2]} xu</b><button type="button" data-bothu="${n}" aria-label="Bỏ ${esc(it[1])}">Bỏ</button></li>`).join('')}</ul>
          <div class="tu-mua"><button type="button" class="ar-btn ar-btn-play" data-mua ${thieu ? 'disabled' : ''}>${thieu ? `Còn thiếu ${thieu} xu` : ds.length > 1 ? `Mua cả bộ, ${tong} xu` : `Mua, ${tong} xu`}</button><button type="button" class="ar-btn ar-btn-ghost" data-thoi>Thôi thử</button></div>
          ${thieu ? `<p class="tu-goi">Khoảng ${Math.ceil(thieu / XU_CAU)} câu đúng nữa là đủ xu.</p>` : ''}</div>` : ''}
        <div class="tu-bo" ${ds.length ? 'hidden' : ''}><p class="tu-bo-t"><span>Bộ đồ của em</span><button type="button" class="tu-ngau" data-ngau title="Mặc ngẫu nhiên đồ em đã có">Mặc ngẫu nhiên</button></p><div class="tu-bo-o">${bo.map((k, i) => k ? `<div class="tu-bo-x${k === kDang && !ds.length ? ' is-dang' : ''}"><button type="button" data-bo="${i}" aria-label="Mặc bộ ${i + 1}"><span aria-hidden="true" data-anh3="${k}" data-kieu="dau">${B.head(BC.norm(k))}</span><b>Bộ ${i + 1}</b></button><button type="button" class="tu-bo-luu" data-luubo="${i}" ${k === kDang ? 'disabled' : ''}>Lưu đè</button></div>` : `<div class="tu-bo-x is-trong"><button type="button" data-luubo="${i}" aria-label="Lưu bộ đang mặc vào ô ${i + 1}"><span aria-hidden="true">+</span><b>Lưu bộ này</b></button></div>`).join('')}</div></div>
        ${lv ? `<div class="tu-dau"><p>Vào trận em đang dùng Linh vật <b>${esc(lv.name)}</b>.</p><button type="button" class="ar-btn ar-btn-ghost" data-bolv>Dùng nhân vật này</button></div>` : '<p class="sn-note">Nhân vật này vào trận và lên bục cùng em.</p>'}</div>
      <div class="tu-do"><div class="tu-ngan" role="tablist" aria-label="Ngăn đồ">${BC.NGAN.map((n) => { const it = BC.KHO[n].items, co = it.filter(([id]) => BC.owns(p, n, id)).length; return `<button type="button" role="tab" data-ngan="${n}" aria-selected="${n === ngan}">${BC.KHO[n].name}<small>${co === it.length ? 'đủ' : `${co}/${it.length}`}</small>${thu[n] ? '<i aria-label="đang thử"></i>' : ''}</button>`; }).join('')}</div>
        <div class="tu-o">${BC.KHO[ngan].items.map(([id, ten, gia]) => {
          const dip = dipNay();
          const co = BC.owns(p, ngan, id), mac = !thu[ngan] && dang[ngan] === id, dt = thu[ngan] === id, l = Object.assign({}, dang, { [ngan]: id });
          if (XEM[ngan] && ngan !== 'dau') l.dau = 'khong';
          return `<button type="button" data-mon="${id}" aria-pressed="${mac || dt}" class="${co ? '' : 'is-chua'}${dt ? ' is-thu' : ''}"><span aria-hidden="true" data-anh3="${BC.pack(l)}" data-kieu="${XEM[ngan] ? 'dau' : ngan === 'tay' ? 'nua' : 'nguoi'}">${B[XEM[ngan] || 'svg'](l)}</span><b>${ten}</b><small class="${co ? '' : dt ? 'tu-dthu' : 'tu-gia'}">${mac ? 'Đang mặc' : dt ? 'Đang thử' : co ? '' : gia + ' xu'}</small>${dip && BC.hopDip(dip.id, ngan, id) ? `<i class="tu-dip" title="Hợp dịp ${esc(dip.ten)}">Hợp dịp</i>` : ''}</button>`;
        }).join('')}</div></div></div>`;
    anh3(r.querySelector('.tu-o')); anh3(r.querySelector('.tu-bo'));
    if (song3) { r.querySelector('.tu-hinh').appendChild(cv3); song3.doi(xem); } else if (ba()) tai3D(TEP_ANH).then((S3) => {
      const h = r.querySelector('.tu-hinh'); if (song3 || !h || !$('arTuDo').open) return;
      cv3 = document.createElement('canvas'); cv3.tabIndex = 0; cv3.setAttribute('role', 'img'); cv3.setAttribute('aria-label', 'Nhân vật của em, kéo ngang hoặc bấm phím mũi tên để xoay'); cv3.title = 'Kéo ngang để xoay';
      h.innerHTML = ''; h.appendChild(cv3); song3 = S3.mauSong(cv3, Object.assign({}, myLook(), thu), reduced());
    }).catch(() => { song3 = null; });
  }
  /** Mặc lại một bộ đã lưu: món nào em không còn (bộ cũ, đổi tủ) thì giữ món đang mặc. */
  function macBo(p, k) { const l = BC.norm(k), dang = myLook(); BC.NGAN.forEach((n) => { if (!BC.owns(p, n, l[n])) l[n] = dang[n]; }); p.ban = BC.pack(l); }
  function ngauNhien(p) {
    const l = myLook(); BC.NGAN.filter((n) => n !== 'da').forEach((n) => { const co = BC.KHO[n].items.filter(([id]) => BC.owns(p, n, id)); l[n] = co[Math.floor(A.rng() * co.length)][0]; });
    p.ban = BC.pack(l);
  }
  const TEN_DONG = { vay: 'Vẫy tay', chao: 'Chào', gatdau: 'Gật đầu', phatbieu: 'Giơ tay', nhay: 'Nhảy mừng', votay: 'Vỗ tay' }; let dongI = 0; /* thứ tự nút đổi động tác; "giới thiệu" để dành cho thầy cô dẫn đường */
  function openTu() {
    const d = hop('arTuDo', 'Phòng thay đồ');
    thu = {};
    if (!d.dataset.ok) {
      d.dataset.ok = '1';
      d.addEventListener('close', () => { if (song3) song3.dung(); song3 = cv3 = null; thu = {}; luuEm(); setTimeout(() => { if (!document.querySelector('dialog[open]')) vePhongTN(); }, 60); });
      d.querySelector('.sn-ruot').addEventListener('click', (e) => {
        const p = A.profile(), n = e.target.closest('[data-ngan]'), m = e.target.closest('[data-mon]'), giu = d.querySelector('.tu-o') && d.querySelector('.tu-o').scrollTop, x = (k) => e.target.closest(`[data-${k}]`);
        let f = '', am = 'click';
        if (x('xoay')) { if (song3) song3.xoay(+x('xoay').dataset.xoay * .9); return; }
        if (x('vay')) { /* mỗi lần bấm một động tác: Vẫy tay, rồi các động tác dựng bằng Blender (nếu đã tải); nhãn nút đổi theo động tác kế tiếp */
          const co = global.EduSan3D && global.EduSan3D.dongBlender ? global.EduSan3D.dongBlender() : [], ds = Object.keys(TEN_DONG).filter((k) => k === 'vay' || co.includes(k)), k = ds[dongI % ds.length];
          if (song3) song3.dien(k); dongI = (dongI + 1) % ds.length; x('vay').textContent = TEN_DONG[ds[dongI]]; return; }
        if (n) { ngan = n.dataset.ngan; f = `[data-ngan="${ngan}"]`; }
        else if (m) { const id = m.dataset.mon; f = `[data-mon="${id}"]`; if (BC.wear(p, A.nickName(), ngan, id)) delete thu[ngan]; else if (thu[ngan] === id) delete thu[ngan]; else thu[ngan] = id; }
        else if (x('bothu')) { delete thu[x('bothu').dataset.bothu]; f = '[data-thoi], [data-ngau]'; }
        else if (x('mua')) {
          const ds = dangThu(), tong = ds.reduce((a, k) => a + BC.find(k, thu[k])[2], 0); if (!ds.length || tong > (p.coins || 0)) return;
          ds.forEach((k) => BC.buy(p, A.nickName(), k, thu[k])); thu = {}; f = '[data-ngau]'; am = 'critical';
        }
        else if (x('thoi')) { thu = {}; f = '[data-ngau]'; }
        else if (x('luubo')) { const i = +x('luubo').dataset.luubo, b = boDo(p); b[i] = BC.pack(myLook()); p.boDo = b; f = `[data-bo="${i}"]`; am = 'sparkle'; }
        else if (x('bo')) { const i = +x('bo').dataset.bo, k = boDo(p)[i]; if (k) { macBo(p, k); thu = {}; } f = `[data-bo="${i}"]`; }
        else if (x('ngau')) { ngauNhien(p); thu = {}; f = '[data-ngau]'; }
        else if (x('bolv')) { p.avatar = ''; f = `[data-ngan="${ngan}"]`; }
        else return;
        A.sfx(am); A.save(); A.refreshWallet(); veTu();
        if (!n) d.querySelector('.tu-o').scrollTop = giu;
        const el = d.querySelector(f); if (el) el.focus({ preventScroll: true });
        document.dispatchEvent(new Event('arena:ban'));
      });
    }
    veTu(); mo(d);
  }
  B.openTu = openTu;
  document.addEventListener('click', (e) => { if (e.target.closest('[data-tu-do]')) openTu(); });

  // ============================================================
  // PHÒNG CẢ LỚP: các bạn đứng trong sân trên màn chiếu
  // ============================================================
  const goi = (ten) => { const t = String(ten).trim(); if (t.length <= 10) return t; const c = t.split(/\s+/), hai = c.slice(-2).join(' '); return hai.length <= 11 ? hai : c[c.length - 1]; }; // tên dài: gọi 1, 2 tiếng cuối, cả tên ở chữ nổi khi trỏ vào
  let nen3 = '', hen3 = 0;
  /** Sân trên màn chiếu: chụp sân 3D theo mùa, buổi làm nền; mỗi bạn là ảnh chụp nhân vật 3D. Gọi sau mỗi lần vẽ lại danh sách. */
  function phong3() {
    clearTimeout(hen3);
    hen3 = setTimeout(() => {
      const k = document.querySelector('.sn-phong'); if (!k || !ba()) return;
      anh3(k); if (nen3) return;
      tai3D(['nen', 'nguoi', 'cay', 'canh', 'anh']).then((S3) => S3.anhSan(canhNay(), GOC_PHONG)).then((r) => {
        nen3 = r.anh; const p = document.querySelector('.sn-phong'); if (p && !p.querySelector('.sn-nen3')) p.querySelector('.sn-nen').insertAdjacentHTML('afterend', `<img class="sn-nen3" src="${nen3}" alt="">`);
      }).catch((e) => console.warn('[Sân trên màn chiếu 3D]', e && e.message));
    }, 0);
  }
  /** list: [{ id, name, ban, hinh, off, moi }]. Mỗi bạn vẫn là nút bấm được (sửa tên, mời ra) như trong danh sách. */
  function roomYard(list) {
    if (ba()) phong3();
    const n = list.length, cot = Math.max(5, Math.ceil(Math.sqrt(n * 2)));
    return `<div class="sn-phong" style="--cot:${cot};--hang:${Math.max(1, Math.ceil(n / cot))};background:${ART.matDat(canhNay())}"><svg class="sn-nen" viewBox="0 40 1280 390" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${ART.bg('san', null, canhNay())}</svg>${nen3 ? `<img class="sn-nen3" src="${nen3}" alt="">` : ''}<div class="sn-hang">${list.map((x) =>
      `<button type="button" class="sn-hs${x.off ? ' is-off' : ''}${x.moi ? ' is-moi' : ''}" data-who="${esc(x.id)}" title="${esc(x.name)}${x.off ? ' (mất kết nối)' : ''}, bấm để sửa tên hoặc mời ra"><span class="sn-hinh" aria-hidden="true"${x.hinh ? '' : ` data-anh3="${BC.valid(x.ban) ? x.ban : BC.pack(BC.ofName(x.name))}"`}>${x.hinh || B.svg(BC.valid(x.ban) ? x.ban : BC.ofName(x.name))}</span><span class="sn-ten">${esc(goi(x.name))}</span></button>`).join('')}</div></div>`;
  }
  global.EduArenaSan = { ve, emLook: () => myLook(), roomYard, openDo, thamQuan, state: () => S, KHU, tai3D, co3D: ba, canhNay, anh3, moCau, moTT, moToaNha, moNhaTC, soOn, moTu: () => { openTu(); return $('arTuDo'); }, moThang, may3: () => M3C(), doiSong: () => DS };
  const veNv = $('arVeNv');
  if (veNv) veNv.addEventListener('click', (e) => { const b = e.target.closest('[data-ve-di]'); if (b) raSanDiToi(b.dataset.veDi); });
  document.addEventListener('arena:vi', veTen); /* xong trận, cộng xu, đổi biệt danh: việc của em có thể đã đổi */
  document.addEventListener('arena:ve-nv', veTen);
  const veTN = $('arVeTN'); if (veTN) veTN.addEventListener('click', () => { A.sfx('click'); vePhongTN(); });
  const veTq = $('arVeTq');
  if (veTq) veTq.addEventListener('click', () => { const id = PHONG_VAI[A.role()]; if (TQ && id) thamQuan(id, 'xem'); });
  thay();
  veTen();
  hien();
  // ?thamquan=tin (lop | tin | tv | tt): mở thẳng tham quan phòng đó, vd thầy cô chiếu lên máy chiếu giới thiệu phòng máy
  try {
    const u = new URLSearchParams(location.search), q = u.get('thamquan');
    if (u.get('vao') === 'toanha') global.addEventListener('load', () => moToaNha(u.get('toi') || '', u.get('tiep') === '1'), { once: true }); /* ?vao=toanha&toi=3a (phong= đã là mã phòng cả lớp): mở thẳng toà nhà, vd thầy cô chiếu cho cả lớp xem đường tới phòng */
    if (q && TQ && TQ.co(q) && A.role() === 'san') {
      const p = A.profile(), kieu = BC.daMo(p, q) ? 'vao' : 'khoa';
      setTimeout(() => thamQuan(q, kieu), 0);
    }
  } catch (e) { /* trình duyệt cũ không có URLSearchParams: bỏ qua */ }
})(window);
