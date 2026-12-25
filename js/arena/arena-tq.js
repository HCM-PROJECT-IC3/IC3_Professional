/* ============================================================
   js/arena/arena-tq.js — "Tham quan phòng": kể chuyện 3D theo cuộn trang cho Phòng Tin học (phòng máy vi tính),
   Thư viện, Phòng Truyền thống và Lớp học. Nạp SAU arena-tq-core.js, arena-ban-art.js; TRƯỚC arena-san.js.
     EduArenaTq.mo(id, { kieu, xong })   mở tham quan phòng id (lop | tin | tv | tt)
         kieu 'vao'  lần đầu vào phòng: cuối có nút Vào phòng (xong('vao')) và Về sân trường (xong('ve'))
         kieu 'xem'  xem lại khi đang ở trong phòng: cuối chỉ có Ở lại phòng
         kieu 'khoa' xem trước phòng chưa mở: cuối nói còn mấy trận nữa thì mở
     EduArenaTq.co(id)                   phòng này có tham quan không
   Máy có WebGL thật: phòng dựng bằng 3D (js/arena/san3d/s3-phong.js, nạp khi cần), nhãn và thẻ chữ vẫn là của file này.
   Máy yếu, tắt 3D, hoặc trong lúc tải: khối CSS 3D (mặt phẳng một màu, viền mảnh: không gradient mượt, không phát sáng).
   Mỗi chặng là một đoạn cao đúng một màn; vị trí cuộn quyết định camera (EduArenaTqCore.camAt), chữ cuộn theo.
   Giảm chuyển động: camera nhảy thẳng tới chỗ, không trôi. 0 Firebase: chỉ đọc tệp tĩnh data/may-quay-blender.json (đường
   máy quay Blender), ghi "đã xem" vào hồ sơ trên máy.
   ============================================================ */
(function (global) {
  'use strict';
  const TQ = global.EduArenaTqCore;
  if (!TQ) return;
  const C3 = global.EduCanh3D; // bộ dựng khối + camera theo cuộn dùng chung (js/canh3d.js)
  if (!C3) return;
  const A = () => global.EduArena && global.EduArena.api;
  const { esc, toi, mat, hop, nhan } = C3;

  // ============================================================
  // BỘ DỰNG KHỐI (js/canh3d.js) + phần riêng của các phòng
  // ============================================================
  const W = 1000, H = 340, D = 800;
  /** Thầy cô đứng (tranh phẳng dùng chung với Sân trường: EduArenaBan.lon). */
  const thayCo = (kieu, x, y, z, ry) => (global.EduArenaBan && global.EduArenaBan.lon ? mat(x, y + 83, z, 81, 166, 'transparent', { k: 2, ry, cls: 'c3-nguoi', html: global.EduArenaBan.lon(kieu, true) }) : '');
  const caro = (a, b, n) => `repeating-conic-gradient(${a} 0 25%, ${b} 0 50%) 0 0/${n}px ${n}px`;
  const van = (a, b, n) => `repeating-linear-gradient(90deg, ${a} 0 ${n - 2}px, ${b} ${n - 2}px ${n}px)`;
  /** Vỏ phòng: sàn, trần có đèn, 3 bức tường, chân tường, 3 cửa sổ bên trái (phía trước để ngỏ cho camera nhìn vào). */
  function vo(o) {
    let s = mat(0, 0, -D / 2 + 200, W, D + 400, null, { rx: 90, bg: o.san }) // sàn kéo ra ngoài cửa: camera đứng ở cửa vẫn thấy sàn dưới chân
      + mat(0, H, -D / 2, W, D, o.tran || '#f4f5f6', { rx: -90 })
      + [-500, -200].map((z) => [-250, 250].map((x) => mat(x, H - 1, z, 140, 44, '#ffffff', { rx: -90, cls: 'tq-vien' })).join('')).join('')
      + mat(0, H / 2, -D, W, H, o.tuong)
      + mat(-W / 2, H / 2, -D / 2, D, H, toi(o.tuong, 0.05), { ry: 90 })
      + mat(W / 2, H / 2, -D / 2, D, H, toi(o.tuong, 0.1), { ry: -90 })
      + mat(0, 13, -D + 1, W, 26, o.chan) + mat(-W / 2 + 1, 13, -D / 2, D, 26, o.chan, { ry: 90 }) + mat(W / 2 - 1, 13, -D / 2, D, 26, toi(o.chan, 0.06), { ry: -90 });
    [-180, -420, -660].forEach((z) => { s += mat(-W / 2 + 2, 200, z, 150, 120, '#cfe6f5', { ry: 90, cls: 'tq-cuaso' }); });
    return s;
  }
  const bangChu = (tren, giua, duoi, mau) => `<div class="tq-bang" style="color:${mau || '#1f2a37'}"><small>${tren}</small><b>${giua}</b>${duoi ? `<span>${duoi}</span>` : ''}</div>`;

  // ============================================================
  // 4 PHÒNG
  // ============================================================
  /** Phòng Tin học: 2 dãy bàn, mỗi bàn 3 bộ máy; máy giữa bàn đầu bên trái là máy của em (đang mở câu hỏi). */
  function phongTin(ctx) {
    const M = TQ.PHONG.tin.mau;
    let s = vo({ tuong: '#e6eef4', chan: '#9cb2c3', san: caro('#e7e3d9', '#dad4c6', 160) });
    s += mat(0, 200, -D + 2, 440, 150, '#ffffff', { k: 4, g: 'bang', cls: 'tq-vien tq-day', html: bangChu('Việc hôm nay', `Đúng ${ctx.goal || 10} câu`, `Đã đúng: ${Math.min(ctx.correct || 0, ctx.goal || 10)}`, '#1f4f7a') });
    s += mat(340, 272, -D + 2, 46, 46, '#ffffff', { cls: 'tq-vien tq-dongho' });
    s += hop(0, 296, -430, 46, 14, 40, '#e9ecef') + hop(0, 310, -430, 4, 30, 4, '#9aa3ad', { gon: 1 });
    // Bàn giáo viên cạnh bảng, thầy Tin học đứng sau
    s += hop(-330, 0, -680, 180, 74, 76, '#a8754d', { g: 'bang' }) + pc(-360, 74, -690, 0) + thayCo('tin', -290, 0, -738);
    // 2 dãy x 2 hàng bàn học sinh
    [-260, -440].forEach((z, hang) => [-260, 260].forEach((x, cot) => {
      s += ban(x, z);
      [-120, 0, 120].forEach((dx) => { const em = !hang && !cot && !dx; s += pc(x + dx, 74, z - 16, em) + ghe(x + dx, z + 60, em ? '#f2b233' : M, em); });
    }));
    // Nội quy trên tường phải, điều hoà
    s += mat(W / 2 - 2, 180, -300, 200, 236, '#ffffff', { ry: -90, k: 4, g: 'noiquy', cls: 'tq-vien tq-giay', html: '<h4>Nội quy phòng máy</h4><ol><li>Không mang đồ ăn, nước uống vào phòng.</li><li>Ngồi thẳng, mắt cách màn hình 50 đến 70 cm.</li><li>Không tự ý tháo, cắm dây.</li><li>Học xong tắt máy: Start, rồi Shut down.</li></ol>' });
    s += hop(W / 2 - 17, 262, -580, 100, 30, 30, '#f3f5f7', { ry: -90 });
    // Tên các bộ phận của máy em
    s += nhan(-260, 128, -282, 'Màn hình', 'may') + nhan(-262, 75, -240, 'Bàn phím', 'may') + nhan(-228, 79, -252, 'Chuột', 'may') + nhan(-212, 118, -290, 'Thân máy', 'may');
    return s;
  }
  /** Một bộ máy tính trên bàn: chân + màn hình, thân máy đứng cạnh, bàn phím, chuột. em: máy của em (màn hình có câu hỏi). */
  function pc(x, y, z, em) {
    const g = em ? 'may' : '';
    return hop(x, y, z - 4, 8, 14, 8, '#3a3f47', { gon: 1 })
      + hop(x, y + 14, z - 2, 58, 38, 5, '#2b2f36', { g: em ? 'may man' : '' })
      + mat(x, y + 33, z + 0.8, 52, 32, '#2f6fa8', { k: 10, g: em ? 'man' : '', cls: 'tq-man', html: em ? manCauHoi() : manNen() })
      + hop(x + 44, y, z - 4, 16, 40, 42, '#d6dbe1', { g })
      + hop(x, y, z + 22, 46, 2.5, 15, '#3a3f47', { gon: 1, g })
      + hop(x + 32, y, z + 24, 6, 3, 10, '#4a505a', { gon: 1, g });
  }
  const manNen = () => '<div class="tq-mn"><i></i><i></i><i></i><u></u></div>';
  const manCauHoi = () => '<div class="tq-cq"><p>Thiết bị nào là thiết bị vào?</p><span>A. Màn hình</span><span class="is-dung">B. Bàn phím</span><span>C. Loa</span><span>D. Máy in</span></div>';
  function ban(x, z) {
    return hop(x, 71, z, 360, 3, 70, '#c99a6b') + hop(x - 177, 0, z, 4, 71, 66, '#ad7f55') + hop(x + 177, 0, z, 4, 71, 66, '#ad7f55') + hop(x, 30, z - 32, 350, 40, 3, '#ad7f55', { gon: 1 });
  }
  function ghe(x, z, mau, em) {
    const g = em ? 'cho' : '';
    return hop(x, 0, z, 5, 42, 5, '#555b63', { gon: 1 }) + hop(x, 42, z, 40, 5, 40, mau, { g }) + hop(x, 47, z + 18, 40, 36, 4, mau, { g });
  }

  /** Thư viện: kệ sách theo từng bài, Sổ tay câu sai mở trên bàn đọc, 4 hộp ôn cách quãng. */
  function phongTv() {
    const M = TQ.PHONG.tv.mau, MAU = ['#2f7fc4', '#3f9a62', '#e08a2c', '#c8402f', '#8a4f9e', '#2a9d9a', '#d8b23a', '#5b6b7d'];
    let s = vo({ tuong: '#f1ead9', chan: '#b89b6a', san: van('#d9bc8f', '#c6a678', 64) });
    const sach = (seed) => Array.from({ length: 5 }, (_, r) => `<div class="tq-tang">${Array.from({ length: 14 }, (_, i) => `<i style="background:${MAU[(seed * 7 + r * 5 + i * 3) % MAU.length]};height:${70 + ((seed + r * 3 + i * 7) % 5) * 6}%"></i>`).join('')}</div>`).join('');
    [-360, -120, 120, 360].forEach((x, i) => {
      s += hop(x, 0, -772, 222, 232, 48, '#8a5a3b', { g: 'ke' }) + mat(x, 116, -747.5, 206, 216, '#6e472e', { k: 4, html: `<div class="tq-ke">${sach(i)}</div>` });
      s += mat(x, 250, -774, 110, 26, '#ffffff', { k: 4, cls: 'tq-vien tq-the-ten', g: 'ke', html: `Bài ${i + 1}` });
    });
    [-300, -560].forEach((z, i) => { s += hop(-478, 0, z, 200, 200, 40, '#8a5a3b', { ry: 90 }) + mat(-457, 100, z, 186, 186, '#6e472e', { ry: 90, k: 4, html: `<div class="tq-ke">${sach(i + 4)}</div>` }); });
    // 2 bàn đọc
    const banDoc = (x, z, g) => hop(x, 72, z, 210, 4, 110, '#c99a6b', { g }) + [-96, 96].map((dx) => [-48, 48].map((dz) => hop(x + dx, 0, z + dz, 5, 72, 5, '#9a6a45', { gon: 1 })).join('')).join('')
      + [-60, 60].map((dx) => hop(x + dx, 0, z + 82, 40, 44, 36, M, { gon: 1, g: 'cho' }) + hop(x + dx, 44, z + 98, 40, 34, 4, M, { gon: 1, g: 'cho' })).join('');
    s += banDoc(-200, -380) + banDoc(210, -380);
    // Sổ tay câu sai mở trên bàn
    s += hop(-200, 76, -380, 88, 2, 60, '#2f6b45', { gon: 1, g: 'so' }) + mat(-200, 78.4, -380, 84, 56, '#fbf8f0', { rx: 90, k: 6, g: 'so', cls: 'tq-so', html: '<div><b>Sổ tay câu sai</b><span class="tq-the-cau">Thiết bị nào là thiết bị vào?</span><span class="tq-the-cau">Tệp .xlsx mở bằng phần mềm nào?</span></div><div><b>Bài 1: Phần cứng</b><span class="tq-the-cau is-lat">Đáp án: Bàn phím</span><span class="tq-the-cau">Ổ cứng lưu gì?</span></div>' });
    // 4 hộp ôn: hôm nay, sau 1 ngày, 3 ngày, 7 ngày
    ['Hôm nay', '1 ngày', '3 ngày', '7 ngày'].forEach((t, i) => {
      const x = 144 + i * 44, c = ['#5b6b7d', '#2f7fc4', '#3f9a62', '#e08a2c'][i];
      s += hop(x, 76, -392, 40, 26, 34, c, { g: 'hop' }) + hop(x, 102, -394, 32, 9, 2, '#ffffff', { gon: 1 }) + hop(x, 102, -386, 32, 6, 2, '#ffffff', { gon: 1 });
      s += mat(x, 89, -374.6, 34, 12, '#ffffff', { k: 8, cls: 'tq-nhan-hop', html: t });
    });
    // Quầy thủ thư
    s += hop(330, 0, -170, 200, 90, 66, '#8a5a3b') + thayCo('thuthu', 330, 0, -226) + hop(290, 90, -170, 40, 6, 28, '#e08a2c', { gon: 1 });
    s += mat(W / 2 - 2, 196, -430, 170, 90, '#ffffff', { ry: -90, k: 4, cls: 'tq-vien tq-giay', html: '<h4>Thư viện</h4><p>Đọc và ôn trong yên lặng.</p>' });
    return s;
  }

  /** Phòng Truyền thống: 7 tấm bảng 7 vùng đất trên tường, Trùm cuối ở tường phải, tủ kỷ vật có sao và rương xu. */
  function phongTt(ctx) {
    const MAU = ['#2f7fc4', '#3f9a62', '#e08a2c', '#8a4f9e', '#c8402f', '#2a9d9a', '#5b6b7d'];
    const v = ctx.vung && ctx.vung.length ? ctx.vung : TQ.VUNG;
    let s = vo({ tuong: '#f4ecdf', chan: '#a47d55', san: caro('#ddd3c1', '#d2c6b1', 160) }) + mat(0, 0.6, -420, 360, 680, '#b3473a', { rx: 90 });
    s += mat(0, 298, -798, 560, 40, '#8a4f9e', { k: 4, cls: 'tq-bang-ten', html: 'HÀNH TRÌNH IC3' });
    v.slice(0, 7).forEach((r, i) => {
      s += mat(-390 + i * 130, 186, -797, 112, 150, '#ffffff', { k: 4, g: i ? 'vung' : 'vung v1 cho', cls: 'tq-vien tq-vung', html: `<i style="background:${MAU[i % MAU.length]}"></i><b>${i + 1}</b><span>${esc(r.name)}</span>` });
    });
    s += mat(W / 2 - 2, 186, -600, 130, 150, '#1f2a37', { ry: -90, k: 4, g: 'vung', cls: 'tq-vung is-trum', html: `<i style="background:#ffd96b"></i><b>${v.length + 1}</b><span>Trùm cuối</span>` });
    // 2 tủ kỷ vật: đế gỗ, sao, rương xu, Linh vật, mặt kính trong
    [-200, 200].forEach((x) => {
      s += hop(x, 0, -420, 170, 80, 72, '#8a5a3b', { g: 'tu' });
      s += [0, 1, 2].map((k) => mat(x - 56 + k * 22, 96, -420, 20, 20, 'transparent', { k: 6, g: 'tu', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.2 5.8 20.9l1.6-7L2 9.2l7.1-.6z" fill="#e2a42c" stroke="#8a5a12" stroke-width="1.2"/></svg>' })).join('');
      s += hop(x + 44, 80, -420, 42, 24, 28, '#a8652f', { g: 'tu' }) + hop(x + 44, 104, -420, 42, 8, 28, '#c98a4a', { g: 'tu' }) + hop(x + 44, 96, -405.5, 8, 8, 1, '#e2a42c', { gon: 1 });
      s += hop(x, 80, -400, 18, 22, 14, '#2f7fc4', { gon: 1 }) + hop(x, 102, -400, 14, 12, 12, '#f2d0a8', { gon: 1 });
      s += hop(x, 80, -420, 170, 96, 72, '#d4ebf3', { cls: 'tq-kinh', g: 'tu' });
    });
    s += thayCo('tt', 390, 0, -650); // thầy cầm cờ Tổ quốc (tranh dùng chung với Sân trường)
    return s;
  }

  /** Lớp học: bảng đen có mã phòng, bục giảng, 3 hàng bàn đôi; bàn đầu bên trái là chỗ của em (máy tính bảng đang mở ô nhập mã). */
  function phongLop() {
    let s = vo({ tuong: '#f2dfa6', chan: '#c4a04c', san: caro('#ddd4c6', '#cfc4b3', 160) });
    s += mat(0, 298, -798, 380, 30, '#c8402f', { k: 4, cls: 'tq-bang-ten', html: 'DẠY TỐT, HỌC TỐT' });
    s += mat(0, 186, -797, 470, 160, '#2f5a46', { k: 4, g: 'bang', cls: 'tq-bang-den', html: bangChu('Mã phòng', '4H7K9M', 'Không có số 0, 1 và chữ O, I, L', '#ffffff') });
    s += hop(0, 0, -700, 760, 14, 140, '#b98a5a') + hop(-280, 14, -690, 150, 72, 64, '#9a6a45') + thayCo('chunhiem', -210, 14, -742);
    [-560, -400, -240].forEach((z) => [-230, 230].forEach((x) => {
      const em = z === -240 && x < 0, g = em ? 'ban cho' : '';
      s += hop(x, 0, z, 156, 72, 50, '#c99a6b', { g }) + hop(x, 0, z + 56, 156, 42, 26, '#a97b52', { g });
      if (em) s += hop(x, 72, z - 2, 40, 2, 28, '#3a3f47', { gon: 1 }) + mat(x, 85, z - 15, 40, 26, '#ffffff', { rx: 14, k: 8, g: 'ban', cls: 'tq-vien tq-may-bang', html: '<div class="tq-nhap"><small>Họ và tên</small><span>Nguyễn Văn An</span><small>Mã phòng</small><span>4H7K9M</span><b>Vào phòng</b></div>' });
    }));
    return s;
  }
  const CANH = { tin: phongTin, tv: phongTv, tt: phongTt, lop: phongLop };

  // ============================================================
  // HỘP THOẠI CUỘN
  // ============================================================
  let T = null; // { d, id, kieu, xong, ds, m (bộ máy cuộn của js/canh3d.js) }
  function ctxOf(id, kieu) {
    const api = A(), p = api ? api.profile() : {}, C = global.EduArenaCore, Q = global.EduArenaQuestCore, BC = global.EduArenaBanCore;
    const ngay = C && C.dailyOf && api ? C.dailyOf(p, api.today()) : null;
    return {
      goal: ngay ? ngay.goal : 10, correct: ngay ? ngay.correct : 0, games: (p && p.games) || 0,
      khoa: kieu === 'khoa', moSau: BC && BC.PHONG[id] ? BC.PHONG[id].mo : 0,
      vung: Q && Q.REGIONS ? Q.REGIONS.filter((r) => !r.final).map((r) => ({ name: r.name, lead: r.lead })) : null,
    };
  }
  function nutCuoi(kieu, id) {
    if (kieu === 'vao') return `<button type="button" class="ar-btn ar-btn-play" data-kq="vao">${esc(TQ.PHONG[id].vao)}</button><button type="button" class="ar-btn ar-btn-ghost" data-kq="ve">Về sân trường</button>`;
    if (kieu === 'khoa') return '<button type="button" class="ar-btn ar-btn-play" data-kq="ve">Về sân trường</button>';
    return '<button type="button" class="ar-btn ar-btn-play" data-kq="ve">Ở lại phòng</button>';
  }
  function dung(id, kieu) {
    const ph = TQ.PHONG[id], ctx = ctxOf(id, kieu), ds = TQ.chuong(id, ctx), n = ds.length;
    const the = ds.map((c, i) => `<section class="tq-c" data-k="${i}" aria-labelledby="arTqC${i}"><div class="tq-the">
        <small class="tq-so-chang">${i + 1}/${n}</small><h3 id="arTqC${i}">${esc(c.ten)}</h3><p>${esc(c.chu)}</p>
        ${i === 0 ? '<p class="tq-goi">Cuộn xuống hoặc bấm Tiếp để đi qua từng góc phòng.</p>' : ''}
        <div class="tq-nut">${i < n - 1 ? '<button type="button" class="ar-btn ar-btn-play" data-tiep>Tiếp</button>' : nutCuoi(kieu, id)}</div>
      </div></section>`).join('');
    const cham = ds.map((c, i) => `<li><button type="button" data-den="${i}" aria-label="Chặng ${i + 1}: ${esc(c.ten)}"><b>${i + 1}</b><span>${esc(c.nhan || c.ten)}</span></button></li>`).join('');
    const bo = kieu === 'vao' ? `<button type="button" class="ar-btn ar-btn-ghost tq-bo" data-kq="vao">Bỏ qua, vào phòng</button>` : '<button type="button" class="ar-btn ar-btn-ghost tq-bo" data-kq="ve">Đóng</button>';
    return {
      ds, html: `<div class="tq-cuon" tabindex="-1">
        <div class="tq-dinh"><div class="tq-canh" aria-hidden="true"><div class="tq-tg">${CANH[id](ctx)}</div></div>
          <div class="tq-thanh" aria-hidden="true"><i></i></div></div>
        ${the}</div>
        <div class="tq-dau"><b id="arTqTen"><i style="background:${ph.mau}"></i>Tham quan ${esc(ph.ten)}</b><ol class="tq-cham" aria-label="Các chặng">${cham}</ol>${bo}</div>`, /* thanh đầu nằm ngoài vùng cuộn: thẻ chữ cuộn lên không đè lên tên phòng */
    };
  }

  /** Đường máy quay giữa các chặng, dựng trong Blender (scripts/blender/may-quay.py, phần "phong" của data/may-quay-blender.json).
   *  Chỉ gắn khi hai đầu mỗi đoạn trùng góc máy của chặng (bảng chặng đổi mà chưa xuất lại thì vẫn đi thẳng như cũ). */
  let duongP = null;
  function ganDuong(id, ds) {
    (duongP = duongP || fetch('data/may-quay-blender.json').then((r) => (r.ok ? r.json() : null)).then((d) => (d && d.phong) || {}, () => ({}))).then((P) => {
      const doan = P[id], gan = (a, b) => a && b && a.length === b.length && a.every((v, k) => Math.abs(v - b[k]) < 1);
      if (!doan || doan.length !== ds.length - 1 || !doan.every((m, i) => gan(m[0], ds[i].cam) && gan(m[m.length - 1], ds[i + 1].cam))) return;
      doan.forEach((m, i) => { ds[i].duong = m; });
    });
  }
  function co(id) { return !!(TQ.PHONG[id] && CANH[id]); }
  function mo(id, o) {
    if (!co(id)) return false;
    o = o || {};
    const kieu = o.kieu || 'xem';
    let d = document.getElementById('arTq');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'arTq'; d.className = 'tq';
      d.setAttribute('aria-labelledby', 'arTqTen');
      document.body.appendChild(d);
      d.addEventListener('click', bam);
      d.addEventListener('cancel', (e) => { e.preventDefault(); dong('ve'); });
    }
    if (T) dongNgay();
    const b = dung(id, kieu);
    d.innerHTML = b.html;
    d.style.setProperty('--mau', TQ.PHONG[id].mau);
    if (kieu === 'vao') { const api = A(), p = api && api.profile(); if (p) { p.tqXem = Object.assign({}, p.tqXem, { [id]: 1 }); api.save(); } }
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    document.documentElement.classList.add('tq-mo');
    const cuon = d.querySelector('.tq-cuon'), thanh = d.querySelector('.tq-thanh i'), n = b.ds.length;
    T = { d, id, kieu, xong: o.xong, ds: b.ds };
    // Camera theo cuộn (js/canh3d.js); màn rộng: góc nhìn theo bề ngang, màn hẹp nhìn rộng hơn một chút
    T.m = C3.chay({
      cuon, canh: d.querySelector('.tq-canh'), tg: d.querySelector('.tq-tg'), ds: b.ds,
      goc: (w, h) => Math.max(w * (w >= 900 ? 0.6 : 0.62), h * 0.55),
      onChang: (k) => {
        d.querySelectorAll('.tq-c').forEach((s, i) => s.classList.toggle('is-on', i === k));
        d.querySelectorAll('[data-den]').forEach((x, i) => { if (i === k) x.setAttribute('aria-current', 'step'); else x.removeAttribute('aria-current'); x.classList.toggle('is-qua', i <= k); });
      },
      onKhung: (f) => { thanh.style.transform = `scaleX(${n > 1 ? Math.min(1, f / (n - 1)) : 1})`; },
    });
    cuon.focus({ preventScroll: true });
    ganDuong(id, b.ds);
    dung3(id, kieu);
    return true;
  }
  /** Thay khối CSS bằng phòng 3D thật khi tải xong; lỗi hoặc máy chậm thì giữ bản CSS. */
  function dung3(id, kieu) {
    const SAN = global.EduArenaSan, me = T, canh = me.d.querySelector('.tq-canh'), tg = me.d.querySelector('.tq-tg'), BC = global.EduArenaBanCore;
    if (!SAN || !SAN.tai3D || !SAN.co3D() || !BC) return;
    const ctx = ctxOf(id, kieu), vung = ctx.vung && ctx.vung.length ? ctx.vung : TQ.VUNG;
    SAN.tai3D(['nen', 'nguoi', 'cay', 'canh', 'anh', 'phong']).then((S3) => (T !== me ? null : S3.phong({
      khung: canh, id, ctx, vung, canh: SAN.canhNay(), yen: C3.reduced(), cam: () => me.m.cam(), P: () => me.m.P(),
      tam: () => [tg.offsetLeft / (canh.clientWidth || 1), tg.offsetTop / (canh.clientHeight || 1)],
      sanSang: () => canh.classList.add('is-3d'), cham: () => { canh.classList.remove('is-3d'); me.p3 = null; },
    }))).then((p) => { if (!p) return; if (T !== me) p.dung(); else me.p3 = p; }).catch((e) => console.warn('[Tham quan phòng 3D]', e && e.message));
  }
  function bam(e) {
    if (!T) return;
    const kq = e.target.closest('[data-kq]'), tiep = e.target.closest('[data-tiep]'), d = e.target.closest('[data-den]');
    if (kq) { sfx(); dong(kq.dataset.kq); return; }
    if (tiep) { sfx(); T.m.den(T.m.k() + 1); return; }
    if (d) { sfx(); T.m.den(+d.dataset.den); }
  }
  const sfx = () => { const api = A(); if (api && api.sfx) api.sfx('click'); };
  function dongNgay() {
    if (!T) return;
    T.m.dung();
    if (T.p3) T.p3.dung();
    if (T.d.open) { if (T.d.close) T.d.close(); else T.d.removeAttribute('open'); }
    T.d.innerHTML = '';
    document.documentElement.classList.remove('tq-mo');
    T = null;
  }
  function dong(kq) {
    if (!T) return;
    const xong = T.xong;
    dongNgay();
    if (xong) xong(kq === 'vao' ? 'vao' : 've');
  }

  global.EduArenaTq = { mo, co, dong, ctx: ctxOf, state: () => (T ? { id: T.id, kieu: T.kieu, ds: T.ds, k: T.m.k(), f: T.m.f(), cam: T.m.cam(), muc: T.m.muc(), ba: !!T.p3 } : null) };
})(window);
