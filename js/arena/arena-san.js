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
  const W = 1280, H = 430, Y0 = 306, Y1 = 416, TOC = 300; // khung tranh, vạch đất trên và dưới, tốc độ đi (đơn vị tranh mỗi giây)
  const PH = ART.PHONG, P = BC.PHONG;
  const phongCho = (id) => { const x = PH[id].x; return { id, phong: id, x: x + 37, y: Y0, hop: [x - 106, 148, 212, 114], cua: [x + 10, 196, 54, 66], den: [x, 148], chu: P[id].ten }; };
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
      { id: 'lan', ten: 'Lan', x: 474, y: 376, do: 1, noi: 'Mình đố bạn một câu trong bài đang học nhé. Đúng được xu.' },
      { id: 'minh', ten: 'Minh', x: 206, y: 404, tay: 'sach', noi: 'Mình vừa ở Thư viện ra. Câu sai ôn lại là lần sau làm đúng.' },
      { id: 'nam', ten: 'Nam', x: 958, y: 396, ao: 'theduc', tay: 'banh', noi: 'Giờ ra chơi bọn mình đá bóng. Em luyện xong thì ra chơi cùng.' },
      { id: 'bong', ten: 'Bống', x: 1160, y: 404, noi: 'Phòng nào có dấu Đến đây là phòng em cần vào đó.' },
    ] },
    cong: { ten: 'Cổng trường', vao: [640, 356], cho: [
      { id: 'tu', x: 176, y: Y0, hop: [110, 150, 136, 118], cua: [110, 158, 136, 104], den: [176, 150], chu: 'Tủ đồ', nhan: 'Tủ đồ', di: () => openTu() },
      { id: 'vao', x: 640, y: Y0, hop: [528, 100, 224, 166], cua: [532, 146, 216, 116], den: [640, 146], chu: 'Vào sân trường', di: () => sang('san') },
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

  const cho = (x, y) => `left:${x}px;top:${y}px;z-index:${Math.round(y)};--s:${(0.86 + (y - 300) / 118 * 0.24).toFixed(3)}`;
  const nguoi = (hinh, ten, cls, x, y, them, ai) => `<div class="sn-nguoi ${cls}" style="${cho(x, y)}">${ai ? `<button type="button" class="sn-than" data-ai="${ai}" aria-label="Nói chuyện với ${esc(ten)}">${hinh}</button>` : `<div class="sn-than">${hinh}</div>`}${ten ? `<span class="sn-ten">${esc(ten)}</span>` : ''}${them || ''}</div>`;
  const ngay = () => (C && C.dailyOf ? C.dailyOf(A.profile(), A.today()) : null);
  const nvNay = () => BC.nhiemVu(A.profile(), ngay());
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
    S = { khu: id, x: x0, y: y0, dich: null, raf: 0, nv, toi: dich, mo, canh: cn };
    const choHtml = k.cho.map((c) => {
      if (!c.hop) return `<button type="button" class="sn-bien" data-cho="${c.id}" style="left:${c.x}px;top:${c.y - 10}px">${c.nhan}</button>`;
      const khoa = c.phong && !mo[c.phong], la = c.id === dich;
      return `<button type="button" class="sn-cho${khoa ? ' is-khoa' : ''}${la ? ' is-dich' : ''}" data-cho="${c.id}" aria-label="${esc(c.chu)}${khoa ? ', chưa mở' : ''}${la ? ', nơi em cần đến' : ''}" style="left:${c.hop[0]}px;top:${c.hop[1]}px;width:${c.hop[2]}px;height:${c.hop[3]}px;--cx:${c.cua[0] - c.hop[0]}px;--cy:${c.cua[1] - c.hop[1]}px;--cw:${c.cua[2]}px;--ch:${c.cua[3]}px">`
        + (khoa ? `<span class="sn-khoa" aria-hidden="true"><svg viewBox="0 0 20 22" width="14" height="16"><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="#fff" stroke-width="2.400"/><rect x="2" y="10" width="16" height="11" rx="2" fill="#fff"/><rect x="9" y="13.500" width="2" height="4" rx="1" fill="#3a2a1e"/></svg>Mở sau ${P[c.phong].mo} trận</span>` : '')
        + (c.nhan && !la ? `<span class="sn-nhan">${c.nhan}</span>` : '')
        + (la ? `<span class="sn-den" style="left:${c.den[0] - c.hop[0]}px;top:${c.den[1] - c.hop[1]}px">Đến đây</span>` : '') + '</button>';
    }).join('');
    const aiHtml = k.ai.map((a) => nguoi(a.lon ? B.lon(a.lon) : B.svg(Object.assign(BC.ofName(a.ten + id), a.ao ? { ao: a.ao } : {}, a.tay ? { tay: a.tay } : {})), a.ten, 'sn-ban' + (a.lon ? ' sn-lon' : ''), a.x, a.y,
      a.do ? `<button type="button" class="sn-do" data-do>${con ? 'Đố bạn' : 'Mai đố tiếp'}</button>` : '', a.id)).join('');
    box.innerHTML = `<div class="sn-khung${cn ? ` is-${cn.mua} is-${cn.buoi} is-${cn.troi}` : ''}" tabindex="0" role="group" aria-label="${k.ten}. Bấm vào cửa phòng để vào, bấm vào thầy cô hay các bạn để hỏi chuyện. Phím mũi tên để đi.">
      <div class="sn-dat"><svg class="sn-nen" viewBox="-20 0 1320 430" aria-hidden="true">${ART.bg(id, mo, cn)}</svg>
        <svg class="sn-duong" viewBox="0 0 1280 430" aria-hidden="true"><path/></svg>
        ${choHtml}${aiHtml}${nguoi(B.svg(myLook()), 'Em', 'sn-em', S.x, S.y)}
      </div>${!reduced() && ART.hat ? ART.hat(cn) : ''}${cn ? `<span class="sn-mua">${esc(cn.ten)}</span>` : ''}<div class="sn-loi" role="dialog" aria-live="polite" hidden></div></div>
      <div class="sn-duoi"><p class="sn-nv" role="status"><b>${nv.phong ? 'Việc của em' : 'Xong việc'}</b> <span>${esc(nv.viec)}</span>${nv.phong ? ' <button type="button" class="sn-dua" data-dua>Đưa em tới</button>' : ''}</p>
        ${ng ? `<span class="sn-tien" title="Đủ ${ng.goal} câu đúng trong ngày thì nhận 1 vé mở hộp"><span class="sn-tien-t">${ng.done ? 'Hôm nay đã nhận vé' : `Hôm nay ${ng.correct}/${ng.goal} câu đúng`}</span><span class="sn-tien-v" role="progressbar" aria-valuemin="0" aria-valuemax="${ng.goal}" aria-valuenow="${ng.correct}"><i style="width:${Math.round((ng.done ? ng.goal : ng.correct) / ng.goal * 100)}%"></i></span></span>` : ''}
        <button type="button" class="sn-gv" data-gv>Thầy cô: mở phòng cho cả lớp</button></div>`;
    S.khung = box.querySelector('.sn-khung'); S.dat = box.querySelector('.sn-dat'); S.em = box.querySelector('.sn-em'); S.loi = box.querySelector('.sn-loi'); S.duong = box.querySelector('.sn-duong path');
    co();
    // Nhiệm vụ mới: thầy cô gần nhất nhắc một lần (lần sau chỉ còn dòng "Việc của em" và vạch chỉ đường)
    if (nv.phong && p.sanNv !== nv.id) { p.sanNv = nv.id; A.save(); setTimeout(() => { if (S && S.khu === id) giaoViec(); }, reduced() ? 0 : 450); }
  }
  /** Vừa khung: máy tính thấy trọn bề ngang (màn thấp thì chỉ cắt bớt trời, không cắt biển tên trường), điện thoại thấy trọn chiều cao và khung hình chạy theo em. */
  function co() {
    if (!S || !S.khung || !S.khung.clientWidth) return false;
    const cw = S.khung.clientWidth, hep = cw < 820;
    const cao = Math.max(hep ? 270 : (H - 54) * cw / W, Math.min(hep ? 400 : H * cw / W, global.innerHeight - S.khung.getBoundingClientRect().top - global.scrollY - 52));
    S.khung.style.height = cao + 'px';
    S.sc = hep ? cao / H : cw / W; S.cw = cw; S.lech = cao - H * S.sc;
    may();
    return true;
  }
  function may() {
    const thua = W * S.sc - S.cw;
    S.tx = thua > 1 ? -Math.max(0, Math.min(thua, S.x * S.sc - S.cw / 2)) : 0;
    S.dat.style.transform = `translate(${S.tx}px, ${S.lech}px) scale(${S.sc})`;
    duong();
  }
  /** Vạch chấm từ chân em tới cửa cần vào. */
  function duong() {
    const c = S.toi && KHU[S.khu].cho.find((x) => x.id === S.toi);
    if (!c || !S.duong) { if (S.duong) S.duong.setAttribute('d', ''); return; }
    const gan = Math.hypot(c.x - S.x, c.y - S.y) < 40;
    S.duong.setAttribute('d', gan ? '' : `M${S.x.toFixed(0)} ${(S.y - 4).toFixed(0)}Q${((S.x + c.x) / 2).toFixed(0)} ${Math.min(Y1, Math.max(S.y, c.y) + 30).toFixed(0)} ${c.x} ${c.y}`);
  }
  const ghim = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : (a + b) / 2);
  function dat() { if (!Number.isFinite(S.x) || !Number.isFinite(S.y)) { S.x = KHU[S.khu].vao[0]; S.y = KHU[S.khu].vao[1]; } S.em.style.cssText = cho(S.x, S.y); may(); }
  /** Đi tới (x, y), tới nơi thì gọi xong(). Máy đặt giảm chuyển động: tới luôn. */
  function di(x, y, xong) {
    if (!S.sc && !co()) return;
    dong();
    S.phim = null;
    S.dich = { x: ghim(x, 24, W - 24), y: ghim(y, Y0, Y1), xong };
    if (reduced()) { S.x = S.dich.x; S.y = S.dich.y; dat(); S.dich = null; if (xong) xong(); return; }
    chay();
  }
  function chay() {
    if (S.raf) return;
    let t0 = performance.now();
    S.em.classList.add('is-di');
    const me = S;
    const buoc = (t) => {
      if (S !== me || !me.khung.isConnected || box.offsetParent === null) { me.raf = 0; return; }
      // Mốc rAF có thể SỚM hơn performance.now() lúc bắt đầu → dt âm. Âm + đứng đúng đích (xa = 0) từng cho 0/0 = NaN → em bị vẽ ở góc trái trên mái nhà.
      const dt = Math.max(0, Math.min(.05, (t - t0) / 1000)); t0 = Math.max(t0, t);
      let dx = 0, dy = 0, het = false, d = me.dich;
      if (d) {
        dx = d.x - me.x; dy = d.y - me.y;
        const xa = Math.hypot(dx, dy), q = TOC * dt;
        if (xa <= Math.max(q, .5)) { me.x = d.x; me.y = d.y; het = true; } else { me.x = ghim(me.x + dx / xa * q, 24, W - 24); me.y = ghim(me.y + dy / xa * q, Y0, Y1); }
      } else if (me.phim && (me.phim.x || me.phim.y)) {
        dx = me.phim.x; dy = me.phim.y;
        const n = Math.hypot(dx, dy);
        me.x = ghim(me.x + dx / n * TOC * dt, 24, W - 24); me.y = ghim(me.y + dy / n * TOC * .7 * dt, Y0, Y1);
      } else het = true;
      if (!Number.isFinite(me.x) || !Number.isFinite(me.y)) { me.x = KHU[me.khu].vao[0]; me.y = KHU[me.khu].vao[1]; } // chốt chặn cuối: không bao giờ vẽ em ngoài sân
      if (Math.abs(dx) > 1) me.em.querySelector('.sn-than').style.transform = dx < 0 ? 'scaleX(-1)' : '';
      const z = me.em.style.zIndex; me.em.style.cssText = cho(me.x, me.y); if (z !== me.em.style.zIndex) ngo();
      may();
      if (het) { me.raf = 0; me.dich = null; me.em.classList.remove('is-di'); if (d && d.xong) d.xong(); return; }
      me.raf = requestAnimationFrame(buoc);
    };
    S.raf = requestAnimationFrame(buoc);
  }
  /** Thầy cô, các bạn đứng gần thì quay mặt về phía em. */
  function ngo() {
    box.querySelectorAll('.sn-ban').forEach((el) => {
      const x = parseFloat(el.style.left);
      if (Math.abs(x - S.x) < 220) el.querySelector('.sn-than').style.transform = S.x < x ? 'scaleX(-1)' : '';
    });
  }
  function sang(id) {
    const xong = () => { ve(id); box.classList.remove('is-sang'); const b = box.querySelector('.sn-khung'); if (b) b.focus({ preventScroll: true }); };
    if (reduced()) { xong(); return; }
    box.classList.add('is-sang'); A.sfx('whoosh');
    setTimeout(xong, 190);
  }

  // ── Lời thầy cô, các bạn: bóng chữ cạnh người nói, nằm trọn trong khung ──
  function noi(aiId, chu, nut) {
    const a = KHU[S.khu].ai.find((x) => x.id === aiId), el = a && box.querySelector(`[data-ai="${aiId}"]`);
    if (!a) return;
    const L = S.loi;
    L.innerHTML = `<p><b>${esc(a.ten)}</b> ${esc(chu)}</p>${nut && nut.length ? `<div class="sn-loi-nut">${nut.map((n, i) => `<button type="button" class="ar-btn ${i ? 'ar-btn-ghost' : 'ar-btn-play'}" data-loi="${i}">${esc(n[0])}</button>`).join('')}</div>` : ''}<button type="button" class="sn-loi-x" data-loi="x" aria-label="Đóng">×</button>`;
    L.hidden = false;
    L._nut = nut || [];
    const k = S.khung.getBoundingClientRect(), r = el.getBoundingClientRect(), w = L.offsetWidth, h = L.offsetHeight;
    const thay = r.right > k.left && r.left < k.right;
    const cx = thay ? r.left + r.width / 2 - k.left : k.width / 2;
    const left = ghim(cx - w / 2, 8, k.width - w - 8);
    let top = thay ? r.top - k.top - h - 12 : 8, duoi = false;
    if (top < 6) { top = Math.min(k.height - h - 6, thay ? r.bottom - k.top - 30 : 8); duoi = true; }
    L.style.left = left + 'px'; L.style.top = Math.max(6, top) + 'px';
    L.style.setProperty('--mui', ghim(cx - left, 18, w - 18) + 'px');
    L.classList.toggle('is-duoi', duoi); L.classList.toggle('is-xa', !thay);
    const f = L.querySelector('[data-loi="0"]') || L.querySelector('[data-loi]'); if (f) f.focus({ preventScroll: true });
  }
  function dong() { if (S && S.loi && !S.loi.hidden) { S.loi.hidden = true; S.loi._nut = []; } }
  const diToi = (id) => { const c = KHU[S.khu].cho.find((x) => x.id === id); if (c) di(c.x, c.y, () => toi(c, true)); };
  /** Người giao việc của khu (cô Tổng phụ trách trong sân, bác bảo vệ ở cổng) nhắc việc. */
  function giaoViec() {
    const nv = S.nv, a = KHU[S.khu].ai.find((x) => x.giao);
    if (!a) return;
    if (!nv.phong) { noi(a.id, nv.viec + dipSapToi()); return; }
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
    if (a.giao) { giaoViec(); return; }
    let chu = a.noi;
    if (a.id === 'tt1') chu = thuThu(chu);
    if (a.id === 'thay') chu += boVuaRoi();
    if (a.phong && S.nv.phong && a.phong !== S.nv.phong) chu += ` Việc của em bây giờ ở ${P[S.nv.phong].ten}.`;
    noi(a.id, chu, a.do ? [['Đố mình đi', () => { dong(); openDo(a.ten); }], ['Để sau', dong]] : null);
  }

  /** Em đã tới chỗ c. theoDuong: đi theo nút "Đưa em tới" (không hỏi lại). */
  function toi(c, theoDuong) {
    if (!c.phong) { c.di(); return; }
    const p = A.profile(), kq = theoDuong && BC.daMo(p, c.phong) ? 'vao' : BC.vaoPhong(p, c.phong, S.nv);
    if (kq === 'vao') { vao(c.phong); return; }
    const a = KHU[S.khu].ai.find((x) => x.phong === c.phong) || KHU[S.khu].ai.find((x) => x.giao), T = S.nv.phong && P[S.nv.phong], ten = P[c.phong].ten;
    const den = T ? [`Đi tới ${T.ten}`, () => diToi(S.nv.phong)] : null;
    if (kq === 'khoa') {
      noi(a.id, `${ten} mở khi em đã luyện ${P[c.phong].mo} trận ở Phòng Tin học, em đang có ${p.games || 0} trận. ${S.nv.viec}`, [den, ['Ở lại sân', dong]].filter(Boolean));
    } else {
      noi(a.id, `Không sao, em đi nhầm phòng thôi. Đây là ${ten}, nơi ${P[c.phong].muc}. Việc của em bây giờ ở ${T.ten}.`, [den, [`Vẫn vào ${ten}`, () => vao(c.phong)]]);
    }
  }
  /** Mở đúng nội dung của phòng. */
  function vao(id) {
    dong();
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
    if (S && S.em) { const t = S.em.querySelector('.sn-than'), v = B.svg(myLook()); if (S.ve !== v) { S.ve = v; t.innerHTML = v; } const d = box.querySelector('.sn-do'); if (d) d.textContent = BC.doLeft(A.profile(), A.today()) ? 'Đố bạn' : 'Mai đố tiếp'; }
    document.querySelectorAll('[data-ban-em]').forEach((el) => { el.innerHTML = B.svg(myLook()); });
  }
  // Tên phòng ở dải "Về sân trường" của các màn con
  const TEN_VAI = { student: 'Lớp học', solo: 'Phòng Tin học', minigame: 'Phòng Truyền thống: Hành trình IC3', teacher: 'Thầy cô mở phòng cho cả lớp' };
  function veTen() { const t = $('arVeTen'); if (t) t.textContent = TEN_VAI[A.role()] || ''; }

  if (box) {
    box.addEventListener('click', (e) => {
      if (!S || !S.khung) return;
      const l = e.target.closest('[data-loi]');
      if (l) { const n = S.loi._nut[+l.dataset.loi]; if (n) n[1](); else dong(); return; }
      if (e.target.closest('.sn-loi')) return;
      if (e.target.closest('[data-gv]')) { A.sfx('click'); goMode('teacher'); return; }
      if (e.target.closest('[data-dua]')) { A.sfx('click'); diToi(S.toi); return; }
      if (!e.target.closest('.sn-khung')) return;
      if (!S.sc && !co()) return;
      const c = e.target.closest('[data-cho]'), q = e.target.closest('[data-do]'), ai = e.target.closest('[data-ai]');
      if (c) { const k = KHU[S.khu].cho.find((x) => x.id === c.dataset.cho); A.sfx('click'); di(k.x, k.y, () => toi(k)); return; }
      if (q) { const n = KHU[S.khu].ai.find((x) => x.do); A.sfx('click'); di(n.x + (S.x < n.x ? -62 : 62), n.y + 4, () => openDo(n.ten)); return; }
      if (ai) { const a = KHU[S.khu].ai.find((x) => x.id === ai.dataset.ai); A.sfx('click'); di(a.x + (S.x < a.x ? -66 : 66), a.y + 6, () => hoi(a)); return; }
      if (!S.loi.hidden) { dong(); return; }
      const r = S.dat.getBoundingClientRect();
      di((e.clientX - r.left) / S.sc, (e.clientY - r.top) / S.sc);
    });
    const giu = new Set(), MUI = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const tinh = () => { S.phim = [...giu].reduce((a, k) => ({ x: a.x + MUI[k][0], y: a.y + MUI[k][1] }), { x: 0, y: 0 }); };
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && S && S.loi && !S.loi.hidden) { dong(); S.khung.focus({ preventScroll: true }); return; }
      if (!MUI[e.key] || !S || !trongSan() || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.nodeName) || e.target.closest('[role="tablist"]')) return;
      if (!S.sc && !co()) return;
      e.preventDefault(); dong(); giu.add(e.key); S.dich = null; tinh(); chay();
    });
    document.addEventListener('keyup', (e) => { if (giu.delete(e.key) && S) tinh(); });
    global.addEventListener('blur', () => { giu.clear(); if (S) S.phim = null; });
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
      <div class="tu-em"><div class="tu-hinh">${B.svg(xem)}</div><p class="tu-xu"><b>${p.coins || 0}</b> xu</p>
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
  global.EduArenaSan = { ve, roomYard, openDo, state: () => S, KHU };
  thay();
  veTen();
  hien();
})(window);
