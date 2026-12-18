/* ============================================================
   js/arena/arena-san.js — Sân trường đi lại được, Tủ đồ, câu "Bạn đố em", và sân trường trên màn chiếu của phòng cả lớp.
   Nạp SAU arena.js và arena-viet.js, TRƯỚC arena-room.js. Dữ liệu ở hồ sơ biệt danh trên máy em, 0 mạng, 0 Firebase.
     EduArenaBan.em()                  bộ đồ của em (chuỗi ngắn)
     EduArenaBan.openTu()              mở Tủ đồ
     EduArenaSan.roomYard(list)        HTML các bạn đứng trong sân (sảnh phòng, màn chiếu)
   Phòng chức năng mở dần theo số trận (EduArenaBanCore.PHONG); nhiệm vụ dẫn em tới đúng phòng, vào nhầm thì thầy cô giải thích.
   Không xao nhãng: thầy cô, các bạn đứng yên, chỉ em di chuyển khi em bấm; đố vui tối đa 5 câu có xu mỗi ngày.
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.EduArena && global.EduArena.api;
  const B = global.EduArenaBan, BC = global.EduArenaBanCore, ART = global.EduArenaSanArt, C = global.EduArenaCore;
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
  // Camera góc nhìn thứ ba: phóng quanh em (máy tính / điện thoại), em đứng ở 80% chiều cao khung, nhìn trước theo hướng đi
  const ZOOM_PC = 1.45, ZOOM_DT = 1.15, MAT = .8;
  let banMo = false; // đang mở Bản đồ (toàn cảnh)
  const PH = ART.PHONG, P = BC.PHONG, TQ = global.EduArenaTq; // TQ: tham quan phòng 3D (không có file đó thì vào phòng như cũ)
  const phongCho = (id) => { const x = PH[id].x; return { id, phong: id, x: x + 37, y: Y0, hop: [x - 106, 148, 212, 114], cua: [x + 10, 196, 54, 66], den: [x + 37, 230], chu: P[id].ten }; }; // "Đến đây" ngay trên cửa (camera phóng to vẫn thấy)
  // Chỗ bấm được: hop = vùng bấm (tranh), cua = phần sáng lên khi là nơi cần đến, den = chân dấu "Đến đây", (x, y) = chỗ em đứng
  const KHU = {
    san: { ten: 'Sân trường', vao: [640, 380], cho: ['lop', 'tin', 'tv', 'tt'].map(phongCho).concat([
      { id: 'bt', phong: 'bt', x: 548, y: 312, hop: [498, 186, 100, 114], cua: [502, 204, 92, 62], den: [548, 186], chu: 'Bảng tin' },
      { id: 'ra', x: 640, y: Y1, nhan: 'Ra cổng', chu: 'Ra cổng trường', di: () => sang('cong') },
    ]), ai: [
      { id: 'cn', lon: 'chunhiem', ten: 'Cô chủ nhiệm', x: 70, y: 346, phong: 'lop', noi: 'Thầy cô chiếu mã phòng lên bảng thì em vào Lớp học, nhập họ tên và mã 6 ký tự là vào cùng cả lớp. Mã không có số 0, 1 và chữ O, I, L nên em đừng lo nhầm.' },
      { id: 'thay', lon: 'tin', ten: 'Thầy Tin học', x: 300, y: 344, phong: 'tin', noi: 'Phòng Tin học để luyện câu hỏi theo từng bài. Mỗi câu đúng em được xu để mua đồ.' },
      { id: 'tpt', lon: 'tpt', ten: 'Cô Tổng phụ trách', x: 700, y: 346, giao: 1, phong: 'bt' },
      { id: 'tt1', lon: 'thuthu', ten: 'Cô thủ thư', x: 832, y: 344, phong: 'tv', noi: 'Câu nào em làm sai, cô giữ lại trong Sổ tay câu sai. Ôn lại hai, ba lần là em nhớ.' },
      { id: 'tt2', lon: 'tt', ten: 'Thầy Phòng Truyền thống', x: 1062, y: 344, phong: 'tt', noi: 'Hành trình IC3 đi qua 7 vùng đất. Mỗi chặng là một trận ngắn, qua chặng thì đi tiếp.' },
      { id: 'lan', ten: 'Lan', x: 440, y: 376, do: 1, noi: 'Mình đố bạn một câu trong bài đang học nhé. Đúng được xu.' },
      { id: 'minh', ten: 'Minh', x: 206, y: 404, tay: 'sach', noi: 'Mình vừa ở Thư viện ra. Câu sai ôn lại là lần sau làm đúng.' },
      { id: 'nam', ten: 'Nam', x: 958, y: 396, ao: 'theduc', noi: 'Giờ ra chơi bọn mình đá bóng. Em luyện xong thì ra chơi cùng.' },
      { id: 'bong', ten: 'Bống', x: 1160, y: 404, noi: 'Phòng nào có dấu Đến đây là phòng em cần vào đó.' },
    ] },
    cong: { ten: 'Cổng trường', vao: [640, 356], cho: [
      { id: 'tu', x: 176, y: Y0, hop: [110, 150, 136, 118], cua: [110, 158, 136, 104], den: [176, 150], chu: 'Tủ đồ', nhan: 'Tủ đồ', di: () => openTu() },
      { id: 'vao', x: 640, y: Y0, hop: [528, 100, 224, 166], cua: [532, 146, 216, 116], den: [640, 200], chu: 'Vào sân trường', di: () => sang('san') },
      { id: 'hop', x: 1004, y: Y0, hop: [912, 110, 184, 156], cua: [916, 180, 176, 84], den: [1004, 110], chu: 'Căn-tin: mở hộp Linh vật', nhan: 'Mở hộp Linh vật', di: () => $('arOpenPacks').click() },
    ], ai: [
      { id: 'bv', lon: 'baove', ten: 'Bác bảo vệ', x: 800, y: 320, giao: 1, noi: 'Chào cháu. Các phòng học ở trong sân, cháu bấm vào cổng để vào.' },
      { id: 'bm', lon: 'banhmi', ten: 'Cô bán bánh mì', x: 262, y: 320, noi: 'Bánh mì nóng đây. Học xong ra ăn cho có sức.' },
      { id: 'ct', lon: 'cantin', ten: 'Cô căn-tin', x: 1124, y: 320, noi: `Căn-tin có hộp Linh vật, mỗi hộp ${(C && C.PACK_PRICE) || 100} xu. Xu có được khi em trả lời đúng.` },
      { id: 'ti', ten: 'Tí', x: 470, y: 344, noi: 'Tủ đồ ở góc kia. Có xu là mua được áo dài, nón lá.' },
      { id: 'hoa', ten: 'Hoa', x: 912, y: 348, noi: 'Lần đầu vào trường à? Bấm vào cổng để vào sân, các phòng học ở trong đó.' },
    ] },
  };
  let S = null; // { khu, x, y, dich, raf, sc, cw, lech, tx }
  // Mùa, buổi, thời tiết, dịp lễ (js/season-core.js; ?canh=thu,toi,mua để xem trước). Không có file đó thì tranh như cũ.
  const canhNay = () => (global.EduSeason ? global.EduSeason.tuUrl(location.search) : null);
  // Bác bảo vệ chào theo buổi và thời tiết
  const bv = KHU.cong.ai.find((a) => a.id === 'bv');
  Object.defineProperty(bv, 'noi', { get() { const c = canhNay(); return (c ? global.EduSeason.loiChao(c).replace(/\bem\b/g, 'cháu') + ' ' : 'Chào cháu. ') + 'Các phòng học ở trong sân, cháu bấm vào cổng để vào.'; } });
  const box = $('arSan');

  const tiLe = (y) => 0.86 + (y - 300) / 118 * 0.24; // xa thì nhỏ, gần thì to
  const cho = (x, y) => `left:${x}px;top:${y}px;z-index:${Math.round(y)};--s:${tiLe(y).toFixed(3)}`;
  /** Em: đặt bằng transform (không tính lại bố cục mỗi khung hình), số lẻ để đi không bị nấc từng điểm ảnh. */
  const choEm = (x, y) => `left:0;top:0;z-index:${Math.round(y)};transform:translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) translateY(-100%) scale(${tiLe(y).toFixed(4)})`;
  const nguoi = (hinh, ten, cls, x, y, them, ai) => `<div class="sn-nguoi ${cls}" style="${cls === 'sn-em' ? choEm(x, y) : cho(x, y)}">${ai ? `<button type="button" class="sn-than" data-ai="${ai}" aria-label="Nói chuyện với ${esc(ten)}">${hinh}</button>` : `<div class="sn-than">${hinh}</div>`}${ten ? `<span class="sn-ten">${esc(ten)}</span>` : ''}${them || ''}</div>`;
  const ngay = () => (C && C.dailyOf ? C.dailyOf(A.profile(), A.today()) : null);
  const nvNay = () => BC.nhiemVu(A.profile(), ngay());
  // ── Đi nhanh: mọi chỗ trong trường ở một hàng nút dưới tranh; khác khu thì em ra/vào cổng rồi tự đi tới ──
  const DI = [['san', 'lop'], ['san', 'tin'], ['san', 'tv'], ['san', 'tt'], ['san', 'bt'], ['cong', 'tu'], ['cong', 'hop']];
  const TEN_DI = { bt: 'Bảng tin', tu: 'Tủ đồ', hop: 'Căn-tin' }, MAU_DI = { bt: '#b5452f', tu: '#d9352b', hop: '#e2a42c' };
  const KHOA_SVG = '<svg viewBox="0 0 20 22" width="11" height="12" aria-hidden="true"><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.400"/><rect x="2" y="10" width="16" height="11" rx="2" fill="currentColor"/></svg>';
  function diNhanhHtml(khu, mo) {
    const nv = S && S.nv && S.nv.phong;
    return `<nav class="sn-di" aria-label="Đi nhanh tới"><span class="sn-di-t">Đi nhanh</span>${DI.map(([k, id]) => {
      const khoa = P[id] && !mo[id], ten = TEN_DI[id] || (PH[id] && P[id].ten.replace(/^Phòng (?=Truyền)/, '')) || id, la = id === nv;
      return `<button type="button" class="sn-di-o${khoa ? ' is-khoa' : ''}${la ? ' is-dich' : ''}${k === khu ? '' : ' is-xa'}" data-di="${k}.${id}" title="${khoa ? `Mở sau ${P[id].mo} trận` : k === khu ? 'Em đi tới' : (k === 'cong' ? 'Ở cổng trường' : 'Ở trong sân trường')}"${la ? ' aria-current="step"' : ''}><i style="background:${(PH[id] && PH[id].mau) || MAU_DI[id]}"></i>${esc(ten)}${khoa ? KHOA_SVG : ''}</button>`;
    }).join('')}${khuXay()}</nav>`;
  }
  function khuXay() {
    const p = A.profile(), n = daXay(p).length, id = xayTiep(p);
    return id ? `<button type="button" class="sn-di-o sn-di-xay" data-di="san.xay" title="Tới chỗ xây ${esc(thuong(XA[id].ten))}, ${XA[id].gia} xu"><i></i>Xây trường ${n}/${XAY_TT.length}</button>`
      : `<span class="sn-di-o sn-di-xay is-xong"><i></i>Trường đã xây xong ${n}/${XAY_TT.length}</span>`;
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
    const ds = KHU[khu].cho, id = khu === 'san' && xayTiep(A.profile());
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
    const px = x * S.sc + (S.tx || 0), py = y * S.sc + (S.lech || 0);
    box.style.setProperty('--zt', `${(-px * .14).toFixed(1)}px ${(-py * .14).toFixed(1)}px`);
    box.classList.add('is-sang');
    setTimeout(xong, 230);
  }
  // ══ Các nhân vật tương tác: thầy cô, các bạn chào em khi em đi ngang; thỉnh thoảng các bạn chuyền bóng, sang nói chuyện
  //    với nhau, mua bánh mì. Mỗi cảnh vài giây, cách nhau 7–11 giây, dừng khi em đang nói chuyện / mở Bản đồ / máy giảm chuyển động. ══
  const KHOI = { khoi: true };
  const viTri = (a) => a.x + (a.dx || 0);
  const aiOf = (id) => S && KHU[S.khu].ai.find((x) => x.id === id);
  const nguoiEl = (id) => { const b = box.querySelector(`[data-ai="${id}"]`); return b && b.closest('.sn-nguoi'); };
  /** Quay mặt: phai = nhìn sang phải. */
  function quayVe(id, phai) { const el = nguoiEl(id); if (el) el.querySelector('.sn-than').style.transform = phai ? '' : 'scaleX(-1)'; }
  /** Một người đi ngang tới x (đơn vị tranh), chân tay đánh, tới nơi gọi xong(). Dùng thuộc tính translate nên không đụng vị trí gốc. */
  function diToiX(id, x, xong) {
    const a = aiOf(id), el = nguoiEl(id);
    if (!a || !el || !el.animate) { if (xong) xong(); return; }
    const tu = a.dx || 0, den = x - a.x, ms = Math.max(200, Math.abs(den - tu) / 110 * 1000);
    quayVe(id, den > tu); el.classList.add('is-di');
    const an = el.animate([{ translate: `${tu}px 0` }, { translate: `${den}px 0` }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
    an.onfinish = () => { if (el.isConnected) { a.dx = den; el.style.translate = `${den}px 0`; } an.cancel(); el.classList.remove('is-di'); if (xong) xong(); };
  }
  /** Câu nói ngắn trên đầu (tự tắt). */
  function mieng(id, chu, ms) {
    const el = nguoiEl(id);
    if (!el) return;
    const cu = el.querySelector('.sn-mieng'); if (cu) cu.remove();
    const b = document.createElement('span');
    b.className = 'sn-mieng'; b.textContent = chu; b.style.animationDuration = (ms || 2600) + 'ms';
    el.appendChild(b); setTimeout(() => b.remove(), (ms || 2600) + 60);
    kepMieng(b);
  }
  /** Người đứng sát mép khung (máy quay đang theo em) thì đẩy bong bóng vào trong cho đọc được hết. Gọi lại mỗi khi máy quay lia. */
  function kepMieng(b) {
    const el = b.parentNode; if (!el) return;
    const k = box.getBoundingClientRect(), r = b.getBoundingClientRect(), tl = r.width / (b.offsetWidth || 1) || 1;
    const cu = (parseFloat(b.style.getPropertyValue('--lech')) || 0) * tl, L = r.left - cu, P = r.right - cu;
    const n = el.getBoundingClientRect(), giua = (n.left + n.right) / 2;
    const lech = giua < k.left || giua > k.right ? 0 : L < k.left + 8 ? k.left + 8 - L : P > k.right - 8 ? k.right - 8 - P : 0;
    b.style.setProperty('--lech', lech / tl + 'px');
  }
  /** Vẫy tay (tay phải giơ lên, lắc 2 lần). */
  function vay(id) {
    const el = nguoiEl(id), t = el && el.querySelector('.arm-r');
    if (t && t.animate) t.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-150deg)', offset: .25 }, { transform: 'rotate(-115deg)', offset: .45 }, { transform: 'rotate(-150deg)', offset: .65 }, { transform: 'rotate(0)' }], { duration: 1200, easing: 'ease-in-out' });
  }
  /** Em đi ngang qua thì người đó quay sang, vẫy tay chào (mỗi người một lần mỗi lần vào khu, cách nhau ít nhất 2,5 giây). */
  function chaoEm() {
    if (!S || !S.daDi || reduced() || !S.loi || !S.loi.hidden) return;
    const now = Date.now(); S.chao = S.chao || {};
    if (now - (S.chaoLuc || 0) < 2500) return;
    const a = KHU[S.khu].ai.find((x) => !S.chao[x.id] && !x.ban && Math.abs(viTri(x) - S.x) < 105 && Math.abs(x.y - S.y) < 70);
    if (!a) return;
    S.chao[a.id] = 1; S.chaoLuc = now;
    quayVe(a.id, S.x > viTri(a)); vay(a.id);
    mieng(a.id, a.id === 'bv' || a.id === 'bm' ? 'Chào cháu.' : a.lon ? 'Chào em.' : 'Chào bạn.', 1800);
  }
  // ── Quả bóng của Nam và Bống: lăn qua lại khi hai bạn chuyền nhau ──
  const BONG_SVG = '<svg viewBox="-8 -8 16 16" width="15" height="15" aria-hidden="true"><circle r="7" fill="#fff" stroke="#3a2a1e" stroke-width="1.400"/><path d="M0-3.200l3 2.200-1.100 3.400h-3.800l-1.100-3.400z" fill="#2c2725"/><path d="M0-3.200V-7M3 -1l3.600-1.600M1.900 2.400l2.300 3.400M-1.900 2.400l-2.300 3.400M-3-1l-3.600-1.600" stroke="#2c2725" stroke-width="1"/></svg>';
  let bongO = 'nam';
  const choBong = (id) => { const a = KHU.san.ai.find((x) => x.id === id), b = KHU.san.ai.find((x) => x.id === (id === 'nam' ? 'bong' : 'nam')); return [viTri(a) + (viTri(b) > viTri(a) ? 24 : -24), a.y - 1]; };
  const bongHtml = () => { const [x, y] = choBong(bongO); return `<i class="sn-bong" style="left:${x}px;top:${y}px;z-index:${Math.round(y) + 1}">${BONG_SVG}</i>`; };
  function chuyenBong(xong) {
    const tu = bongO, den = tu === 'nam' ? 'bong' : 'nam', b = box.querySelector('.sn-bong');
    if (!b || !b.animate) { xong(); return; }
    quayVe(tu, viTri(aiOf(den)) > viTri(aiOf(tu))); quayVe(den, viTri(aiOf(tu)) > viTri(aiOf(den)));
    aiOf(tu).ban = aiOf(den).ban = 1;
    const chan = nguoiEl(tu) && nguoiEl(tu).querySelector('.leg-r');
    setTimeout(() => {
      if (chan && chan.animate) chan.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-38deg)', offset: .4 }, { transform: 'rotate(0)' }], { duration: 360, easing: 'ease-out' });
      const [x1, y1] = choBong(tu), [x2, y2] = choBong(den), dx = x2 - x1, dy = y2 - y1;
      // quả bóng nảy lên theo đường cong rồi rơi xuống chân bạn kia; bóng đổ dưới đất đi thẳng (không nảy) nên thấy rõ độ cao
      const an = b.animate([{ translate: '0 0' }, { translate: `${dx * .5}px ${dy * .5}px` }, { translate: `${dx}px ${dy}px` }], { duration: 950, delay: 140, easing: 'linear', fill: 'forwards' });
      const hinh = b.querySelector('svg');
      if (hinh) hinh.animate([{ transform: 'translateY(0) rotate(0)', easing: 'ease-out' }, { transform: `translateY(-34px) rotate(${dx > 0 ? 360 : -360}deg)`, easing: 'ease-in' }, { transform: `translateY(0) rotate(${dx > 0 ? 720 : -720}deg)` }], { duration: 950, delay: 140 });
      an.onfinish = () => {
        b.style.left = x2 + 'px'; b.style.top = y2 + 'px'; b.style.zIndex = Math.round(y2) + 1; an.cancel(); bongO = den;
        mieng(den, ['Bắt được rồi.', 'Chuyền hay đấy.', 'Tới lượt mình.'][Math.floor(Math.random() * 3)], 1600);
        setTimeout(() => { const A1 = aiOf(tu), A2 = aiOf(den); if (A1) A1.ban = 0; if (A2) A2.ban = 0; xong(); }, 1700);
      };
    }, 300);
  }
  /** Bạn A sang chỗ bạn B nói chuyện rồi về chỗ cũ. */
  const sangNoi = (a, b, cau) => (xong) => {
    const A1 = aiOf(a), B1 = aiOf(b);
    if (!A1 || !B1) { xong(); return; }
    const goc = viTri(A1), bx = viTri(B1), toiX = bx + (goc < bx ? -64 : 64), [c1, c2] = cau[Math.floor(Math.random() * cau.length)];
    A1.ban = B1.ban = 1;
    diToiX(a, toiX, () => {
      quayVe(a, bx > toiX); quayVe(b, toiX > bx);
      mieng(a, c1, 2600);
      setTimeout(() => { mieng(b, c2, 2800); }, 1500);
      setTimeout(() => { diToiX(a, goc, () => { A1.ban = B1.ban = 0; xong(); }); }, 4500);
    });
  };
  const CANH = {
    san: [
      chuyenBong,
      sangNoi('minh', 'lan', [['Câu Tin học hôm qua bạn làm đúng không?', 'Mình sai một câu, ôn lại ở Thư viện rồi.'], ['Ra chơi đá bóng với Nam không?', 'Ừ, học xong mình ra.'], ['Bạn luyện được bao nhiêu xu rồi?', 'Đủ mua cái nón lá rồi đấy.']]),
      chuyenBong,
      sangNoi('bong', 'tt2', [['Thầy ơi, chặng sau của Hành trình IC3 ở đâu ạ?', 'Qua đủ chặng này là thấy đường đi tiếp em ạ.']]),
    ],
    cong: [
      sangNoi('ti', 'bm', [['Cô ơi, cho cháu một ổ bánh mì ạ.', 'Của cháu đây, còn nóng giòn.']]),
      sangNoi('hoa', 'ct', [['Hôm nay căn-tin có gì ạ?', 'Có sữa đậu và bánh bao cháu ạ.']]),
    ],
  };
  let henCanh = 0;
  function lichCanh() {
    clearTimeout(henCanh);
    if (reduced()) return;
    henCanh = setTimeout(chayCanh, 7000 + Math.random() * 4000);
  }
  function chayCanh() {
    const me = S;
    if (!me || !me.khung || !me.khung.isConnected || box.offsetParent === null || document.hidden || !me.loi.hidden || me.ban || me.canhDang) { lichCanh(); return; }
    const ds = CANH[me.khu] || [];
    if (!ds.length) return;
    me.canhSo = ((me.canhSo || 0) + 1) % ds.length;
    me.canhDang = true;
    ds[me.canhSo](() => { if (S === me) { me.canhDang = false; lichCanh(); } });
  }
  /** Nơi em cần tới trong khu đang đứng: phòng của nhiệm vụ, hoặc cổng nếu em còn ở ngoài. */
  function dichOf(khu, nv) {
    if (!nv || !nv.phong) return null;
    return khu === 'cong' ? 'vao' : nv.phong;
  }

  function ve(id, giu) {
    const k = KHU[id], p = A.profile(), ng = ngay(), con = BC.doLeft(p, A.today()), nv = nvNay(), dich = dichOf(id, nv), mo = {};
    Object.keys(P).forEach((x) => { mo[x] = BC.daMo(p, x); });
    const cu = giu && S && S.khu === id && Number.isFinite(S.x) && Number.isFinite(S.y);
    const x0 = cu ? ghim(S.x, 24, W - 24) : k.vao[0], y0 = cu ? ghim(S.y, Y0, Y1) : k.vao[1];
    const cn = canhNay();
    S = { khu: id, x: x0, y: y0, vx: 0, vy: 0, ph: 0, huong: 1, nghieng: 0, dich: null, raf: 0, nv, toi: dich, mo, canh: cn, daDi: cu, ban: banMo };
    S.cho = choCua(id);
    const choHtml = S.cho.map((c) => {
      if (!c.hop) return `<button type="button" class="sn-bien" data-cho="${c.id}" style="left:${c.x}px;top:${c.y - 10}px">${c.nhan}</button>`;
      const khoa = c.phong && !mo[c.phong], la = c.id === dich;
      return `<button type="button" class="sn-cho${khoa ? ' is-khoa' : ''}${la ? ' is-dich' : ''}${c.xay ? ' is-xay' : ''}" data-cho="${c.id}" aria-label="${esc(c.chu)}${khoa ? ', chưa mở' : ''}${la ? ', nơi em cần đến' : ''}" style="left:${c.hop[0]}px;top:${c.hop[1]}px;width:${c.hop[2]}px;height:${c.hop[3]}px;--cx:${c.cua[0] - c.hop[0]}px;--cy:${c.cua[1] - c.hop[1]}px;--cw:${c.cua[2]}px;--ch:${c.cua[3]}px">`
        + (khoa ? `<span class="sn-khoa" aria-hidden="true"><svg viewBox="0 0 20 22" width="14" height="16"><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="#fff" stroke-width="2.400"/><rect x="2" y="10" width="16" height="11" rx="2" fill="#fff"/><rect x="9" y="13.500" width="2" height="4" rx="1" fill="#3a2a1e"/></svg>Mở sau ${P[c.phong].mo} trận</span>` : '')
        + (c.nhan && !la && !c.xay ? `<span class="sn-nhan">${c.nhan}</span>` : '')
        + (la ? `<span class="sn-den" style="left:${c.den[0] - c.hop[0]}px;top:${c.den[1] - c.hop[1]}px">Đến đây</span>` : '') + '</button>'
        // chỗ xây: vòng nằm trên mặt đất (sau lưng người đứng gần), biển tên nổi lên trên cùng để không bị ai che
        + (c.xay ? `<button type="button" class="sn-bien is-xay" data-cho="xay" style="left:${c.x}px;top:${c.y - 16}px">${c.nhan} · ${XA[c.xay].gia} xu</button>` : '');
    }).join('');
    k.ai.forEach((a) => { a.dx = 0; }); // vẽ lại thì ai về chỗ của mình
    const aiHtml = k.ai.map((a) => nguoi(a.lon ? B.lon(a.lon, true) : B.svg(Object.assign(BC.ofName(a.ten + id), a.ao ? { ao: a.ao } : {}, a.tay ? { tay: a.tay } : {}), KHOI), a.ten, 'sn-ban' + (a.lon ? ' sn-lon' : ''), a.x, a.y,
      a.do ? `<button type="button" class="sn-do" data-do>${con ? 'Đố bạn' : 'Mai đố tiếp'}</button>` : '', a.id)).join('');
    box.innerHTML = `<div class="sn-khung${cn ? ` is-${cn.mua} is-${cn.buoi} is-${cn.troi}` : ''}" tabindex="0" role="group" aria-label="${k.ten}. Bấm vào cửa phòng để vào, bấm vào thầy cô hay các bạn để hỏi chuyện. Phím mũi tên để đi.">
      <div class="sn-dat"><svg class="sn-nen" viewBox="-20 0 1320 430" aria-hidden="true">${ART.bg(id, mo, cn)}</svg>${id === 'san' ? daXay(p).map((x) => xayHtml(x, cn, x === moiXay)).join('') : ''}
        <svg class="sn-duong" viewBox="0 0 1280 430" aria-hidden="true"><path/></svg>
        ${choHtml}${aiHtml}${nguoi(B.svg(myLook(), KHOI), 'Em', 'sn-em', S.x, S.y)}${id === 'san' && !reduced() ? bongHtml() : ''}
      </div>${!reduced() && ART.hat ? ART.hat(cn) : ''}${cn ? `<span class="sn-mua">${esc(cn.ten)}</span>` : ''}<div class="sn-loi" role="dialog" aria-live="polite" hidden></div></div>
      <div class="sn-duoi"><p class="sn-nv" role="status"><b>${nv.phong ? 'Việc của em' : 'Xong việc'}</b> <span>${esc(nv.viec)}</span>${nv.phong ? ' <button type="button" class="sn-dua" data-dua>Đưa em tới</button>' : ''}</p>
        ${ng ? `<span class="sn-tien" title="Đủ ${ng.goal} câu đúng trong ngày thì nhận 1 vé mở hộp"><span class="sn-tien-t">${ng.done ? 'Hôm nay đã nhận vé' : `Hôm nay ${ng.correct}/${ng.goal} câu đúng`}</span><span class="sn-tien-v" role="progressbar" aria-valuemin="0" aria-valuemax="${ng.goal}" aria-valuenow="${ng.correct}"><i style="width:${Math.round((ng.done ? ng.goal : ng.correct) / ng.goal * 100)}%"></i></span></span>` : ''}
        <button type="button" class="sn-bd" data-bd aria-pressed="${banMo}" title="Xem toàn cảnh trường, chọn nơi muốn tới (phím M)">Bản đồ <kbd>M</kbd></button>
        <button type="button" class="sn-gv" data-gv>Thầy cô: mở phòng cho cả lớp</button>${diNhanhHtml(id, mo)}</div>`;
    box.classList.toggle('is-ban', banMo);
    S.khung = box.querySelector('.sn-khung'); S.dat = box.querySelector('.sn-dat'); S.em = box.querySelector('.sn-em'); S.loi = box.querySelector('.sn-loi'); S.duong = box.querySelector('.sn-duong path');
    S.em.insertAdjacentHTML('beforeend', '<button type="button" class="sn-gan" data-gan hidden></button>'); S.gan = S.em.querySelector('.sn-gan');
    // Nhãn chỉ hiện khi em lại gần (bớt rối, nhìn vào em và việc cần làm); mở Bản đồ thì hiện hết
    S.nhan = [...box.querySelectorAll('.sn-cho, .sn-bien, .sn-ban')].map((el) => {
      const c = el.dataset.cho && S.cho.find((x) => x.id === el.dataset.cho), a = !c && el.querySelector('[data-ai]') && k.ai.find((x) => x.id === el.querySelector('[data-ai]').dataset.ai);
      return c ? { el, x: c.x, y: c.y } : a ? { el, a, y: a.y } : null;
    }).filter(Boolean);
    co(); ganDay();
    k.ai.forEach((a) => { a.ban = 0; }); lichCanh();
    if (moiXay && id === 'san') { const m = XA[moiXay]; moiXay = ''; if (!reduced()) for (let i = 0; i < 7; i++) bui(m.x - 50 + i * 16.6, m.y + 2, i * 40); }
    // Nhiệm vụ mới: thầy cô gần nhất nhắc một lần (lần sau chỉ còn dòng "Việc của em" và vạch chỉ đường)
    if (nv.phong && p.sanNv !== nv.id) { p.sanNv = nv.id; A.save(); setTimeout(() => { if (S && S.khu === id) giaoViec(); }, reduced() ? 0 : 450); }
  }
  /** Vừa khung: chiều cao khung theo màn (máy tính chừa đủ chỗ cho thanh "Việc của em", điện thoại cho tranh to). Tỉ lệ gốc sc0 = thấy trọn
      bề ngang (máy tính) hoặc trọn chiều cao (điện thoại); camera phóng thêm quanh em, Bản đồ thì lùi về sc0. */
  function co() {
    if (!S || !S.khung || !S.khung.clientWidth) return false;
    const cw = S.khung.clientWidth, hep = cw < 820;
    const d = !hep && box.querySelector('.sn-duoi'), chua = d ? d.offsetHeight + 18 : 52;
    const cao = Math.max(hep ? 270 : (H - 54) * cw / W, Math.min(hep ? 400 : H * cw / W, global.innerHeight - S.khung.getBoundingClientRect().top - global.scrollY - chua));
    S.khung.style.height = cao + 'px';
    S.sc0 = hep ? cao / H : cw / W; S.cw = cw; S.cao = cao; S.hep = hep;
    S.zt = zoomMuc(); S.z = S.zt;
    may();
    return true;
  }
  const zoomMuc = () => (S.ban ? 1 : S.hep ? ZOOM_DT : ZOOM_PC);
  /** Camera. dt: đang chạy vòng thì trôi mềm (thu phóng, theo em, nhìn trước theo hướng đi); không có dt thì đặt ngay.
      Trả về true khi còn phải trôi tiếp. */
  function may(dt) {
    const mem = dt !== undefined && Number.isFinite(S.tx) && Number.isFinite(S.ty), k = mem ? 1 - Math.exp(-dt * 6) : 1;
    S.z = mem && Math.abs(S.zt - S.z) > .002 ? S.z + (S.zt - S.z) * k : S.zt;
    const sc = S.sc = S.sc0 * S.z, thuaX = W * sc - S.cw, thuaY = H * sc - S.cao, vh = S.cao / sc;
    const lead = S.ban ? 0 : ghim((S.vx || 0) * (S.hep ? .16 : .32), -120, 120);
    const dx = thuaX > 1 ? -ghim((S.x + lead) * sc - S.cw / 2, 0, thuaX) : -thuaX / 2;
    const dy = thuaY <= 0 ? -thuaY : S.ban ? -thuaY : -ghim((S.y - MAT * vh) * sc, 0, thuaY);
    const con = mem && (Math.abs(dx - S.tx) > .4 || Math.abs(dy - S.ty) > .4 || Math.abs(S.zt - S.z) > .002);
    S.tx = con ? S.tx + (dx - S.tx) * k : dx; S.ty = con ? S.ty + (dy - S.ty) * k : dy; S.lech = S.ty;
    S.dat.style.transform = `translate3d(${S.tx.toFixed(2)}px, ${S.ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
    duong();
    if (con) { box.querySelectorAll('.sn-mieng').forEach(kepMieng); if (S.loi && !S.loi.hidden) datLoi(); }
    return con;
  }
  /** Bản đồ: lùi camera ra toàn cảnh, hiện mọi nhãn và hàng Đi nhanh; tắt thì camera trở lại sau lưng em. */
  function banDo(on) {
    if (!S || !S.khung) return;
    banMo = S.ban = !!on;
    box.classList.toggle('is-ban', banMo);
    const b = box.querySelector('[data-bd]'); if (b) b.setAttribute('aria-pressed', banMo);
    S.zt = zoomMuc();
    if (reduced()) may(); else vong();
  }
  /** Vạch chấm từ chân em tới cửa cần vào. */
  function duong() {
    const c = S.toi && S.cho.find((x) => x.id === S.toi);
    if (!c || !S.duong) { if (S.duong) S.duong.setAttribute('d', ''); return; }
    const gan = Math.hypot(c.x - S.x, c.y - S.y) < 40;
    S.duong.setAttribute('d', gan ? '' : `M${S.x.toFixed(0)} ${(S.y - 4).toFixed(0)}Q${((S.x + c.x) / 2).toFixed(0)} ${Math.min(Y1, Math.max(S.y, c.y) + 30).toFixed(0)} ${c.x} ${c.y}`);
  }
  const ghim = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : (a + b) / 2);
  function dat() { if (!Number.isFinite(S.x) || !Number.isFinite(S.y)) { S.x = KHU[S.khu].vao[0]; S.y = KHU[S.khu].vao[1]; } S.em.style.cssText = choEm(S.x, S.y); may(); ganDay(); }
  /** Đi tới (x, y), tới nơi thì gọi xong(). Máy đặt giảm chuyển động: tới luôn. */
  function di(x, y, xong, cham) {
    if (!S.sc && !co()) return;
    dong();
    S.phim = null; S.daDi = true;
    S.dich = { x: ghim(x, 24, W - 24), y: ghim(y, Y0, Y1), xong };
    S.dich.nhanh = Math.hypot(S.dich.x - S.x, S.dich.y - S.y) > 430; // đường xa thì em chạy
    if (S.ban) banDo(false);
    if (reduced()) { S.x = S.dich.x; S.y = S.dich.y; dat(); S.dich = null; if (xong) xong(); return; }
    dauCham(cham ? S.dich : null);
    chay();
  }
  /** Vòng sáng nhỏ trên mặt sân ở chỗ em vừa bấm (chỉ khi bấm ra sân), tới nơi thì tắt. */
  function dauCham(d) {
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
      if (S !== me || !me.khung.isConnected || box.offsetParent === null) { me.raf = 0; return; }
      // Mốc rAF có thể SỚM hơn performance.now() lúc bắt đầu → dt âm. Âm + đứng đúng đích (xa = 0) từng cho 0/0 = NaN → em bị vẽ ở góc trái trên mái nhà.
      const dt = Math.max(0, Math.min(.05, (t - t0) / 1000)); t0 = Math.max(t0, t);
      const d = me.dich, dangDi = me.em.classList.contains('is-di');
      let tx = 0, ty = 0, toi = false;
      if (d) {
        const dx = d.x - me.x, dy = d.y - me.y, xa = Math.hypot(dx, dy), v = Math.hypot(me.vx, me.vy);
        if (xa <= Math.max(.6, v * dt)) toi = true;
        else { const muon = Math.min(d.nhanh ? VCHAY : VMAX, Math.sqrt(2 * HAM * xa)); tx = dx / xa * muon; ty = dy / xa * muon; }
      } else if (me.phim && (me.phim.x || me.phim.y)) {
        const n = Math.hypot(me.phim.x, me.phim.y), vm = me.phim.chay ? VCHAY : VMAX; tx = me.phim.x / n * vm; ty = me.phim.y / n * vm * .7;
      }
      if (toi) { me.x = d.x; me.y = d.y; me.vx = 0; me.vy = 0; }
      else if (dangDi) {
        // vận tốc tiến dần tới vận tốc mong muốn, mỗi khung hình đổi tối đa TANG·dt
        const ex = tx - me.vx, ey = ty - me.vy, lech = Math.hypot(ex, ey), q = TANG * dt;
        if (lech <= q) { me.vx = tx; me.vy = ty; } else { me.vx += ex / lech * q; me.vy += ey / lech * q; }
        const nx = me.x + me.vx * dt, ny = me.y + me.vy * dt;
        me.x = ghim(nx, 24, W - 24); me.y = ghim(ny, Y0, Y1);
        if (me.x !== nx) me.vx = 0; if (me.y !== ny) me.vy = 0; // chạm mép sân thì thôi trượt theo hướng đó
      }
      if (!Number.isFinite(me.x) || !Number.isFinite(me.y)) { me.x = KHU[me.khu].vao[0]; me.y = KHU[me.khu].vao[1]; me.vx = 0; me.vy = 0; } // chốt chặn cuối: không bao giờ vẽ em ngoài sân
      const v = Math.hypot(me.vx, me.vy), dung = toi || (!tx && !ty && v < 4);
      if (dangDi) {
        if (Math.abs(me.vx) > 18 && Math.sign(me.vx) !== me.huong) { me.huong = Math.sign(me.vx); me.em.querySelector('.sn-than').style.transform = me.huong < 0 ? 'scaleX(-1)' : ''; }
        // chạy thì bước dài hơn (nhịp không tăng gấp rưỡi), bụi mỗi bước; đi thường thì bụi mỗi 2 bước
        const chayNhanh = v > VMAX * 1.08, nua = chayNhanh ? Math.PI : 2 * Math.PI, nhip0 = Math.floor(me.ph / nua);
        me.ph += v * dt / (chayNhanh ? BUOC * 1.25 : BUOC);
        if (v > 150 && Math.floor(me.ph / nua) > nhip0) bui(me.x - me.huong * 10, me.y + 1);
        const bien = dung ? 0 : Math.min(1.4, v / VMAX), sw = Math.sin(me.ph);
        me.em.style.setProperty('--w', (sw * 26 * Math.min(bien, 1.25)).toFixed(2) + 'deg');
        me.em.style.setProperty('--b', (-Math.abs(sw) * 3.2 * bien).toFixed(2) + 'px');
        // nghiêng người về phía trước theo tốc độ (chạy nghiêng nhiều hơn), về thẳng mềm khi dừng
        const ng = dung ? 0 : Math.min(9, Math.abs(me.vx) / VMAX * 5 + (chayNhanh ? 2.5 : 0));
        me.nghieng += (ng - me.nghieng) * Math.min(1, dt * 12);
        const hinh = me.em.querySelector('.sn-than > svg'); if (hinh) hinh.style.transform = Math.abs(me.nghieng) > .15 ? `rotate(${me.nghieng.toFixed(2)}deg)` : '';
        const z = me.em.style.zIndex;
        me.em.style.transform = `translate3d(${me.x.toFixed(2)}px,${me.y.toFixed(2)}px,0) translateY(-100%) scale(${tiLe(me.y).toFixed(4)})`;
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
    if (!S || !S.daDi || S.dich) return null;
    const k = KHU[S.khu]; let tot = null, min = Infinity;
    S.cho.forEach((c) => { const dx = Math.abs(S.x - c.x), dy = Math.abs(S.y - c.y); if (dx < 60 && dy < 44 && dx + dy < min) { min = dx + dy; tot = { c }; } });
    k.ai.forEach((a) => { const dx = Math.abs(S.x - viTri(a)), dy = Math.abs(S.y - a.y) * 1.5; if (dx < 92 && dy < 60 && dx + dy < min) { min = dx + dy; tot = { a }; } });
    return tot;
  }
  const chuGan = (g) => g.c ? (g.c.phong ? `Vào ${P[g.c.phong] ? P[g.c.phong].ten : g.c.chu}` : g.c.nhan || g.c.chu) : g.a.do ? `${g.a.ten} đố em` : `Hỏi ${g.a.ten.replace(/^(Cô|Thầy|Bác)(?= )/, (m) => m.toLowerCase())}`;
  /** Bật nhãn của những chỗ / người trong tầm 140 đơn vị quanh em (chỉ đổi lớp khi khác trước). */
  function nhanGan() {
    if (!S || !S.nhan) return;
    for (const n of S.nhan) { const g = Math.abs((n.a ? viTri(n.a) : n.x) - S.x) < 140 && Math.abs(n.y - S.y) < 120; if (n.el._gan !== g) { n.el._gan = g; n.el.classList.toggle('is-gan', g); } }
  }
  function ganDay() {
    if (!S || !S.gan) return;
    nhanGan(); chaoEm();
    const g = S.loi && !S.loi.hidden ? null : ganNhat(), chu = g ? chuGan(g) : '';
    S.ganNay = g;
    // nút Enter đang chỉ đúng chỗ cần đến thì cất dấu "Đến đây" (một lời nhắc là đủ)
    const dichEl = S.toi && box.querySelector(`.sn-cho[data-cho="${S.toi}"]`); if (dichEl) dichEl.classList.toggle('is-toi', !!(g && g.c && g.c.id === S.toi));
    // sát mép tranh thì nút lệch vào trong (mũi nhọn vẫn chỉ đúng đầu em), không bị khung cắt
    const mep = g ? (S.x > W - 140 ? 'phai' : S.x < 140 ? 'trai' : '') : '';
    if (S.gan.dataset.mep !== mep) { S.gan.dataset.mep = mep; S.gan.className = 'sn-gan' + (mep ? ' is-' + mep : ''); }
    if (S.gan.dataset.chu === chu) return;
    S.gan.dataset.chu = chu;
    S.gan.hidden = !g;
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
      if (a.ban) return; // đang bận nói chuyện với bạn khác thì không quay
      const x = viTri(a), el = nguoiEl(a.id);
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
    S.loiAi = aiId; datLoi();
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
  function dong() { if (S && S.loi && !S.loi.hidden) { S.loi.hidden = true; S.loi._nut = []; ganDay(); } }
  const diToi = (id) => { const c = S.cho.find((x) => x.id === id); if (c) di(c.x, c.y, () => toi(c, true)); };
  /** Người giao việc của khu (cô Tổng phụ trách trong sân, bác bảo vệ ở cổng) nhắc việc. */
  function giaoViec() {
    const nv = S.nv, a = KHU[S.khu].ai.find((x) => x.giao);
    if (!a) return;
    if (!nv.phong) { noi(a.id, nv.viec + (nhacXay() || dipSapToi())); return; }
    const chu = S.khu === 'cong' ? `Chào cháu. ${nv.viec} Phòng ở trong sân, cháu vào cổng rồi đi theo vạch chấm vàng.` : `Chào em. ${nv.viec} Em đi theo vạch chấm vàng tới chỗ có chữ Đến đây.`;
    noi(a.id, chu, [['Đưa em tới', () => diToi(S.toi)], ['Để em tự đi', dong]]);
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
    try {
      const W = global.EduWrongbook, st = W && W.findByName($('arNick').value);
      if (!st) return mac;
      const now = Date.now(), n = Object.values(W.studentBook(st.key).items || {}).filter((it) => it.due <= now).length;
      return n ? `Em có ${n} câu trong Sổ tay đến hạn ôn rồi. Vào Thư viện ôn ngay cho nhớ lâu nhé.` : mac;
    } catch (e) { return mac; }
  }
  function hoi(a) {
    quayVe(a.id, S.x > viTri(a));
    if (a.giao) { giaoViec(); return; }
    let chu = a.noi;
    if (a.id === 'tt1') chu = thuThu(chu);
    if (a.id === 'thay') chu += boVuaRoi();
    if (a.id === 'bong' || a.id === 'minh') { const x = daXay(A.profile()); if (x.length) chu = `Sân mình có ${x.map((i) => thuong(XA[i].ten)).join(', ')} là nhờ em góp xu đấy. ` + chu; }
    if (a.phong && S.nv.phong && a.phong !== S.nv.phong) chu += ` Việc của em bây giờ ở ${P[S.nv.phong].ten}.`;
    noi(a.id, chu, a.do ? [['Đố mình đi', () => { dong(); openDo(a.ten); }], ['Để sau', dong]] : null);
  }

  /** Em đã tới chỗ c. theoDuong: đi theo nút "Đưa em tới" (không hỏi lại). */
  function toi(c, theoDuong) {
    if (!c.phong) { c.di(); return; }
    const p = A.profile(), kq = theoDuong && BC.daMo(p, c.phong) ? 'vao' : BC.vaoPhong(p, c.phong, S.nv);
    if (kq === 'vao') { if (TQ && TQ.co(c.phong) && global.EduArenaTqCore.tuDong(c.phong, p)) { dong(); thamQuan(c.phong, 'vao'); return; } vao(c.phong); return; }
    const a = KHU[S.khu].ai.find((x) => x.phong === c.phong) || KHU[S.khu].ai.find((x) => x.giao), T = S.nv.phong && P[S.nv.phong], ten = P[c.phong].ten;
    const den = T ? [`Đi tới ${T.ten}`, () => diToi(S.nv.phong)] : null;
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
  function hien() { if (A.role() !== 'san') return; if (!S || !S.khung) ve('san'); else ve(S.khu, true); }
  /** Đổi đồ, đổi biệt danh → vẽ lại em; hết lượt đố thì đổi chữ trên nút. */
  function thay() {
    if (S && S.em) { const t = S.em.querySelector('.sn-than'), v = B.svg(myLook(), KHOI); if (S.ve !== v) { S.ve = v; t.innerHTML = v; } const d = box.querySelector('.sn-do'); if (d) d.textContent = BC.doLeft(A.profile(), A.today()) ? 'Đố bạn' : 'Mai đố tiếp'; }
    document.querySelectorAll('[data-ban-em]').forEach((el) => { el.innerHTML = B.svg(myLook()); });
  }
  // Tên phòng ở dải "Về sân trường" của các màn con
  const TEN_VAI = { student: 'Lớp học', solo: 'Phòng Tin học', minigame: 'Phòng Truyền thống: Hành trình IC3', teacher: 'Thầy cô mở phòng cho cả lớp' };
  // Đang ở trong phòng nào thì nút "Tham quan phòng" mở lại đúng phòng đó
  const PHONG_VAI = { student: 'lop', solo: 'tin', minigame: 'tt' };
  function veTen() {
    const t = $('arVeTen'); if (t) t.textContent = TEN_VAI[A.role()] || '';
    const b = $('arVeTq'), id = PHONG_VAI[A.role()]; if (b) b.hidden = !(TQ && id && TQ.co(id));
  }

  if (box) {
    box.addEventListener('click', (e) => {
      if (!S || !S.khung) return;
      const l = e.target.closest('[data-loi]');
      if (l) { const n = S.loi._nut[+l.dataset.loi]; if (n) n[1](); else dong(); return; }
      if (e.target.closest('.sn-loi')) return;
      if (e.target.closest('[data-gv]')) { A.sfx('click'); goMode('teacher'); return; }
      if (e.target.closest('[data-dua]')) { A.sfx('click'); diToi(S.toi); return; }
      const dn = e.target.closest('[data-di]');
      if (dn) { A.sfx('click'); const [k, id] = dn.dataset.di.split('.'); if (banMo) banDo(false); diNhanh(k, id); return; }
      if (e.target.closest('[data-gan]')) { lamGan(); return; }
      if (e.target.closest('[data-bd]')) { A.sfx('click'); banDo(!banMo); return; }
      if (!e.target.closest('.sn-khung')) return;
      if (!S.sc && !co()) return;
      const c = e.target.closest('[data-cho]'), q = e.target.closest('[data-do]'), ai = e.target.closest('[data-ai]');
      if (c) { const k = S.cho.find((x) => x.id === c.dataset.cho); A.sfx('click'); di(k.x, k.y, () => toi(k)); return; }
      if (q) { const n = KHU[S.khu].ai.find((x) => x.do), nx = viTri(n); A.sfx('click'); di(nx + (S.x < nx ? -62 : 62), n.y + 4, () => openDo(n.ten)); return; }
      if (ai) { const a = KHU[S.khu].ai.find((x) => x.id === ai.dataset.ai), ax = viTri(a); A.sfx('click'); di(ax + (S.x < ax ? -66 : 66), a.y + 6, () => hoi(a)); return; }
      if (!S.loi.hidden) { dong(); return; }
      const r = S.dat.getBoundingClientRect();
      di((e.clientX - r.left) / S.sc, (e.clientY - r.top) / S.sc, null, true);
    });
    // Mũi tên hoặc W A S D (theo vị trí phím nên bàn phím gõ tiếng Việt vẫn đi được)
    const giu = new Set(), HUONG = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }, MUI = HUONG;
    const phimOf = (e) => (HUONG[e.key] ? e.key : /^Key[WASD]$/.test(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey ? e.code : '');
    let shift = false;
    const tinh = () => { S.phim = [...giu].reduce((a, k) => ({ x: a.x + MUI[k][0], y: a.y + MUI[k][1], chay: shift }), { x: 0, y: 0, chay: shift }); };
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && S && S.loi && !S.loi.hidden) { dong(); S.khung.focus({ preventScroll: true }); return; }
      if (!S || !trongSan() || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.nodeName) || e.target.isContentEditable || e.target.closest('[role="tablist"]')) return;
      // Enter / Space khi đứng gần cửa hay người (trừ khi đang trỏ vào một nút: để nút tự chạy)
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !e.target.closest('button, a, [role="button"]') && S.ganNay) { e.preventDefault(); lamGan(); return; }
      if (e.key === 'Shift') { shift = true; if (S.phim) tinh(); return; }
      if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) { e.preventDefault(); banDo(!banMo); return; }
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
    global.addEventListener('resize', () => { if (A.role() === 'san') co(); });
    document.addEventListener('arena:role', () => { veTen(); hien(); });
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
    if (!con) { A.toast('Hôm nay em đã trả lời đủ 5 câu. Mai bạn đố tiếp.'); return; }
    const ds = src.questions ? C.buildDeck(src.questions, A.rng, 0, ['choice']).filter(BC.doHop) : [];
    const q = ds.find((x) => !doGan.includes(x.text)) || ds[0];
    if (!q) { A.toast(src.questions ? 'Bộ câu này chưa có câu ngắn để đố.' : 'Đang tải câu hỏi, em thử lại sau vài giây.'); return; }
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
    ruot.querySelector('[data-k]').focus();
  }

  // ── Tủ đồ ──
  let ngan = 'toc', thu = null; // thu: món đang ướm thử mà chưa mua
  const XEM = { toc: 'head', mat: 'head', dau: 'head', da: 'head' };
  function veTu() {
    const p = A.profile(), dang = myLook(), xem = thu ? Object.assign({}, dang, { [ngan]: thu }) : dang, mon = thu && BC.find(ngan, thu);
    const thieu = mon ? Math.max(0, mon[2] - (p.coins || 0)) : 0, r = $('arTuDo').querySelector('.sn-ruot'), lv = p.avatar && C.blookById(p.avatar);
    r.innerHTML = `<div class="tu">
      <div class="tu-em"><div class="tu-hinh">${B.svg(xem, KHOI)}</div><p class="tu-xu"><b>${p.coins || 0}</b> xu</p>
        <div class="tu-mua">${mon ? `<button type="button" class="ar-btn ar-btn-play" data-mua ${thieu ? 'disabled' : ''}>${thieu ? `Còn thiếu ${thieu} xu` : `Mua, ${mon[2]} xu`}</button><button type="button" class="ar-btn ar-btn-ghost" data-thoi>Thôi</button>` : ''}</div>
        ${lv ? `<div class="tu-dau"><p>Vào trận em đang dùng Linh vật <b>${esc(lv.name)}</b>.</p><button type="button" class="ar-btn ar-btn-ghost" data-bolv>Dùng nhân vật này</button></div>` : '<p class="sn-note">Nhân vật này vào trận và lên bục cùng em.</p>'}</div>
      <div class="tu-do"><div class="tu-ngan" role="tablist" aria-label="Ngăn đồ">${BC.NGAN.map((n) => `<button type="button" role="tab" data-ngan="${n}" aria-selected="${n === ngan}">${BC.KHO[n].name}</button>`).join('')}</div>
        <div class="tu-o">${BC.KHO[ngan].items.map(([id, ten, gia]) => {
          const co = BC.owns(p, ngan, id), mac = !thu && dang[ngan] === id, l = Object.assign({}, dang, { [ngan]: id });
          if (XEM[ngan] && ngan !== 'dau') l.dau = 'khong';
          return `<button type="button" data-mon="${id}" aria-pressed="${mac || thu === id}" class="${co ? '' : 'is-chua'}"><span aria-hidden="true">${B[XEM[ngan] || 'svg'](l)}</span><b>${ten}</b><small>${mac ? 'Đang dùng' : co ? '' : gia + ' xu'}</small></button>`;
        }).join('')}</div></div></div>`;
  }
  function openTu() {
    const d = hop('arTuDo', 'Tủ đồ');
    thu = null;
    if (!d.dataset.ok) {
      d.dataset.ok = '1';
      d.querySelector('.sn-ruot').addEventListener('click', (e) => {
        const p = A.profile(), n = e.target.closest('[data-ngan]'), m = e.target.closest('[data-mon]'), giu = d.querySelector('.tu-o') && d.querySelector('.tu-o').scrollTop;
        let f = '';
        if (n) { ngan = n.dataset.ngan; thu = null; f = `[data-ngan="${ngan}"]`; }
        else if (m) { f = `[data-mon="${m.dataset.mon}"]`; if (BC.wear(p, A.nickName(), ngan, m.dataset.mon)) thu = null; else thu = m.dataset.mon; }
        else if (e.target.closest('[data-mua]') && thu) { if (BC.buy(p, A.nickName(), ngan, thu).ok) { f = `[data-mon="${thu}"]`; thu = null; A.sfx('critical'); } }
        else if (e.target.closest('[data-thoi]')) { f = `[data-mon="${thu}"]`; thu = null; }
        else if (e.target.closest('[data-bolv]')) { p.avatar = ''; f = `[data-ngan="${ngan}"]`; }
        else return;
        A.sfx('click'); A.save(); A.refreshWallet(); veTu();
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
  /** list: [{ id, name, ban, hinh, off, moi }]. Mỗi bạn vẫn là nút bấm được (sửa tên, mời ra) như trong danh sách. */
  function roomYard(list) {
    const n = list.length, cot = Math.max(5, Math.ceil(Math.sqrt(n * 2)));
    return `<div class="sn-phong" style="--cot:${cot};--hang:${Math.max(1, Math.ceil(n / cot))}"><svg class="sn-nen" viewBox="0 40 1280 390" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${ART.bg('san', null, canhNay())}</svg><div class="sn-hang">${list.map((x) =>
      `<button type="button" class="sn-hs${x.off ? ' is-off' : ''}${x.moi ? ' is-moi' : ''}" data-who="${esc(x.id)}" title="${esc(x.name)}${x.off ? ' (mất kết nối)' : ''}, bấm để sửa tên hoặc mời ra"><span class="sn-hinh" aria-hidden="true">${x.hinh || B.svg(BC.valid(x.ban) ? x.ban : BC.ofName(x.name))}</span><span class="sn-ten">${esc(goi(x.name))}</span></button>`).join('')}</div></div>`;
  }
  global.EduArenaSan = { ve, roomYard, openDo, thamQuan, state: () => S, KHU };
  const veTq = $('arVeTq');
  if (veTq) veTq.addEventListener('click', () => { const id = PHONG_VAI[A.role()]; if (TQ && id) thamQuan(id, 'xem'); });
  thay();
  veTen();
  hien();
  // ?thamquan=tin (lop | tin | tv | tt): mở thẳng tham quan phòng đó, vd thầy cô chiếu lên máy chiếu giới thiệu phòng máy
  try {
    const q = new URLSearchParams(location.search).get('thamquan');
    if (q && TQ && TQ.co(q) && A.role() === 'san') {
      const p = A.profile(), kieu = BC.daMo(p, q) ? 'vao' : 'khoa';
      setTimeout(() => thamQuan(q, kieu), 0);
    }
  } catch (e) { /* trình duyệt cũ không có URLSearchParams: bỏ qua */ }
})(window);
