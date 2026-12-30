/* ============================================================
   js/arena/arena-mach-core.js — nối cả dự án vào Toà nhà học: phòng nào làm được việc gì, và chuỗi "Một ngày ở trường".
   Không đụng DOM, không mạng, 0 Firebase. Nạp sau js/ve-phong.js. Người dùng: js/arena/arena-toa-nha.js.
   VIEC[phòng] = [{ chu: chữ trên nút, k: kiểu, den: đích, ma: mã đếm (ve-phong.js dem) }]
     k: 'trang' sang trang khác · 'vai' màn khác trong Đấu trường · 'tc' các môn thể thao · 'tu' tủ đồ · 'do' một câu hỏi tại chỗ · 'mat' nghỉ mắt · 'dan', 'trong' nhạc cụ · 'nhay' · 'ngay' việc hôm nay
   Hồ sơ em (chỉ trên máy): p.ngayHoc = { ngay, ds: [{ id, ph, ma, moc }], xong: [id], du: số ngày đã làm đủ, nhan: đã nhận thưởng đủ chuỗi }.
   ============================================================ */
(function (global) {
  'use strict';
  const VP = (typeof module !== 'undefined' && module.exports) ? require('../ve-phong.js') : global.EduVePhong;
  const XU_VIEC = 5, XU_DU = 10;
  const t = (chu, den, ma) => ({ chu, k: 'trang', den, ma });
  const lop = (n) => [t('Học bài Tin tiếp theo', `tu-hoc.html#lop-${n}`, 'hoc'), t('Học bài Toán tiếp theo', `tu-hoc-toan.html#lop-${n}`, 'hoc'), { chu: 'Trả lời một câu trên bảng', k: 'do' }];
  const VIEC = {
    sanh: [{ chu: 'Xem việc hôm nay', k: 'ngay' }],
    thuvien: [t('Ôn câu sai trong Sổ tay', 'index.html?goc=sotay', 'on'), t('Mở kệ sách câu hỏi', 'quiz-shelf.html', '')],
    tin1: [{ chu: 'Luyện một trận', k: 'vai', den: 'solo', ma: 'tran' }, { chu: 'Trả lời một câu trên bảng', k: 'do' }],
    tin2: [t('Sắp xếp tệp trên Máy tính ảo', 'computer-simulator.html', 'tro:computer-simulator')],
    stem: [t('Tháo máy tính ra xem', 'kham-pha-may-tinh.html', 'khampha')],
    khoahoc: [t('Ghép thẻ thiết bị', 'memory-game.html', 'tro:memory-game')],
    robot: [t('Xây trong Thế giới khối', 'the-gioi-khoi.html', 'tro:the-gioi-khoi')],
    tuvan: [t('Làm Thám tử mạng', 'cyber-detective.html', 'tro:cyber-detective')],
    hoitruong: [{ chu: 'Vào phòng thi của lớp', k: 'vai', den: 'student', ma: '' }, t('Đấu Boss trên sân khấu', 'battle-quiz.html', 'tro:battle-quiz')],
    doandoi: [{ chu: 'Đi Hành trình IC3', k: 'vai', den: 'minigame', ma: 'hanhtrinh' }],
    thethao: [{ chu: 'Chọn môn để chơi', k: 'tc', ma: 'thethao' }],
    yte: [{ chu: 'Cho mắt nghỉ 20 giây', k: 'mat' }],
    amnhac: [{ chu: 'Chơi đàn', k: 'dan' }, { chu: 'Đánh trống', k: 'trong' }],
    mithuat: [{ chu: 'Phối đồ cho nhân vật', k: 'tu' }],
    mua: [{ chu: 'Tập một động tác', k: 'nhay' }],
    ngoaingu: [{ chu: 'Trả lời một câu trên bảng', k: 'do' }],
    cantin: [{ chu: 'Đố nhau một câu', k: 'do' }],
    vuon: [{ chu: 'Đố nhau một câu', k: 'do' }],
  };
  ['3a', '3b', '3c', '4a', '4b', '4c', '5a', '5b', '5c'].forEach((id) => { VIEC[id] = lop(id[0]); });
  const viecCua = (ph) => VIEC[ph] || [];

  /* Phòng chức năng của ngày: mỗi ngày một phòng, xoay vòng */
  const CN = [['tin2', 'Sắp xếp tệp trên Máy tính ảo'], ['stem', 'Tháo máy tính ra xem'], ['tuvan', 'Làm Thám tử mạng'], ['robot', 'Xây trong Thế giới khối'], ['khoahoc', 'Ghép thẻ thiết bị'], ['hoitruong', 'Đấu Boss trên sân khấu']];
  const NGAN = { lop: 'Học một bài', tin: 'Luyện một trận', on: 'Ôn câu sai', cn: '', td: 'Chơi một môn thể thao' };
  const soNgay = (h) => { const d = Date.parse(h + 'T00:00:00Z'); return isFinite(d) ? Math.round(d / 864e5) : 0; };
  /** Lớp của em: chỗ ngồi đã chọn, không có thì lớp vào học lần gần nhất, chưa có gì thì 3A. */
  const lopCua = (p) => { const n = (p && p.toaNha) || {}, a = n.ghe && n.ghe.ph; return VIEC[a] && /^[345][abc]$/.test(a) ? a : /^[345][abc]$/.test(n.lop || '') ? n.lop : '3a'; };

  /** Chuỗi việc của hôm nay; sang ngày mới thì lập lại với mốc đếm hiện tại. o: { homNay, doc, on: số câu đến hạn ôn }. Sửa trên p.ngayHoc, trả p.ngayHoc. */
  function hom(p, o) {
    const cu = p.ngayHoc; if (cu && cu.ngay === o.homNay && Array.isArray(cu.ds) && Array.isArray(cu.xong)) return cu;
    const cn = CN[soNgay(o.homNay) % CN.length], ds = [{ id: 'lop', ph: lopCua(p), ma: 'hoc' }, { id: 'tin', ph: 'tin1', ma: 'tran' }];
    if (o.on > 0) ds.push({ id: 'on', ph: 'thuvien', ma: 'on', moc: o.on });
    ds.push({ id: 'cn', ph: cn[0], ma: viecCua(cn[0]).find((v) => v.chu === cn[1]).ma }, { id: 'td', ph: 'thethao', ma: 'thethao' });
    ds.forEach((v) => { if (v.moc === undefined) v.moc = VP.dem(v.ma, o.doc, p); });
    return (p.ngayHoc = { ngay: o.homNay, ds, xong: [], du: (cu && cu.du) || 0, nhan: 0 });
  }
  /** Đối chiếu kết quả thật, cộng xu cho việc vừa xong. Trả { moi: [việc], xu, du: vừa đủ cả chuỗi }. */
  function kiem(p, o) {
    const n = hom(p, o), moi = []; let xu = 0;
    n.ds.forEach((v) => { if (n.xong.includes(v.id)) return; const roi = v.ma === 'on' ? o.on < v.moc : VP.dem(v.ma, o.doc, p) > v.moc; if (roi) { n.xong.push(v.id); moi.push(v); xu += XU_VIEC; } });
    const du = !n.nhan && n.xong.length === n.ds.length; if (du) { n.nhan = 1; n.du++; xu += XU_DU; } if (xu) p.coins = (p.coins || 0) + xu;
    return { moi, xu, du };
  }
  const tenViec = (v) => NGAN[v.id] || (CN.find((c) => c[0] === v.ph) || [])[1] || '';
  /** Việc kế tiếp: { v, i, n } hoặc null khi đã xong hết. */
  function tiep(n) { const i = n.ds.findIndex((v) => !n.xong.includes(v.id)); return i < 0 ? null : { v: n.ds[i], i: i + 1, n: n.ds.length }; }

  /* Câu đố về thiết bị trong toà nhà, đúng bài Thiết bị vào, ra của IC3 */
  const LOAI = { vao: 'Thiết bị vào', ra: 'Thiết bị ra', hai: 'Cả vào và ra' };
  const DO = [['camVat', 'vao'], ['camera', 'vao'], ['mayIn3D', 'ra'], ['kinhHV', 'vao'], ['mayQuay', 'vao'], ['man', 'ra'], ['bangTT', 'hai'], ['kinhVR', 'hai'], ['danDT', 'hai'], ['kiosk', 'hai'], ['bangDiem', 'ra'], ['canDo', 'vao'], ['diemDanh', 'vao'], ['docDT', 'hai']];
  /** TB: K.TB của toà nhà; rng: 0..1; tranh: mã vừa hỏi. Trả { k, hoi, chon: [chữ], dung: vị trí, vi }. */
  function cauDo(TB, rng, tranh) { const ds = DO.filter((x) => TB[x[0]] && x[0] !== tranh), [k, l] = ds[Math.floor(rng() * ds.length) % ds.length], ks = Object.keys(LOAI); return { k, hoi: `${TB[k][0]} là thiết bị vào, thiết bị ra hay cả hai?`, chon: ks.map((x) => LOAI[x]), dung: ks.indexOf(l), vi: TB[k][2] }; }
  /* Người trong toà nhà nói gì khi em hỏi chuyện */
  const LOI = [
    ['Cô chủ nhiệm', ['Học bài mới lúc đầu giờ thì dễ nhớ hơn. Xong bài, em nói lại cho bạn nghe một lần.', 'Em làm sai thì cứ xem lời giải trong Sổ tay. Mai làm lại câu đó.', 'Ngồi thẳng lưng, mắt cách màn hình một cánh tay nhé.']],
    ['Bạn Mai', ['Mình thích phòng STEM nhất, ở đó tháo được máy tính ra xem.', 'Lên vườn trên mái đi, nhìn thấy cả sân trường.', 'Bí mật khẩu thì hỏi thầy cô, đừng đưa cho bạn nào.']],
    ['Bạn Minh', ['Ctrl + S là lưu bài. Mình bấm mỗi khi viết xong một đoạn.', 'Thang máy nhường người mang đồ nặng. Mình đi thang bộ cho khoẻ.', 'Chiều nay câu lạc bộ Robot chạy thử sa bàn mới.']],
    ['Bạn Vy', ['Mình vừa ăn cơm xong, nhớ mang khay về giá trả.', 'Thấy tin nhắn lạ thì mình không bấm vào đường link.', 'Phòng nhạc có đàn piano, em vào chơi thử đi.']],
  ];
  const noi = (i, lan) => { const [ten, ds] = LOI[i % LOI.length]; return { ten, chu: ds[lan % ds.length] }; };

  const API = { VIEC, CN, XU_VIEC, XU_DU, viecCua, lopCua, hom, kiem, tiep, tenViec, cauDo, noi, LOI };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else global.EduArenaMach = API;
})(typeof window !== 'undefined' ? window : globalThis);