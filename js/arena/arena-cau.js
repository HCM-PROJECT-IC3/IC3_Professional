/* ============================================================
   js/arena/arena-cau.js — Sân cầu lông: trả lời đúng thì em giao cầu, rồi tự chạy, canh nhịp và đánh trên sân 3D.
   Luật, đường bay: js/arena/arena-cau-core.js. Hình: js/arena/san3d/s3-cau.js (máy có WebGL) hoặc js/arena/arena-cau-tranh.js (máy yếu), nạp khi mở.
     EduArenaCau.mo({ xong })   mở sân; xong(): gọi khi em rời sân
   Phím: mũi tên để chạy và chọn hướng, A Bổng, S Bỏ nhỏ, D Đập. Điện thoại: kéo nửa trái để chạy, ba nút đánh ở dưới.
   Câu hỏi lấy từ bộ em đang chọn ở Phòng Tin học; câu sai ghi vào Sổ tay câu sai. 0 mạng (ngoài tệp tĩnh), 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.EduArena && global.EduArena.api, C = global.EduArenaCore, K = global.EduArenaCauCore, BC = global.EduArenaBanCore;
  if (!A || !C || !K || !BC) return;
  const esc = A.esc, kep = (v, a, b) => Math.max(a, Math.min(b, v));
  const reduced = () => { try { return global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const BAN = { de: 'duoi.a.congnghe.lencn', vua: 'dinh.c.theduc.bang', kho: 'ngan.c.truot' };
  const NUT = [['bong', 'A', 'Bổng', 'Cao, sâu cuối sân'], ['nho', 'S', 'Bỏ nhỏ', 'Rơi ngay sau lưới'], ['dap', 'D', 'Đập', 'Mạnh khi cầu ở cao']];
  const CHU = 'ABCDEF';
  let d = null, G = null; // d: hộp thoại; G: phiên đang mở

  // ============================================================
  // KHUNG
  // ============================================================
  function khungHtml() {
    return `<div class="cl-canh" data-canh></div>
      <div class="cl-tren"><div class="cl-bang" data-bang hidden></div><div class="cl-gio" data-gio hidden></div>
        <div class="cl-goc"><button type="button" class="cl-nho" data-lam="dung" hidden>Tạm dừng</button><button type="button" class="cl-nho" data-lam="thoat">Về sân trường</button></div></div>
      <p class="cl-goi" data-goi role="status" aria-live="polite" hidden></p><p class="cl-dat" data-dat role="status" hidden></p>
      <div class="cl-noi" data-noi aria-hidden="true"></div>
      <div class="cl-phim" data-phim hidden>${NUT.map(([id, k, ten, chu]) => `<button type="button" data-danh="${id}"><kbd>${k}</kbd><b>${ten}</b><small>${chu}</small></button>`).join('')}</div>
      <p class="cl-meo" data-meo hidden></p>
      <section class="cl-hop" data-hop hidden></section>
      <p class="cl-tai" data-tai>Đang dựng sân cầu lông</p>`;
  }
  const $ = (t) => d.querySelector(`[data-${t}]`);
  function mo(o) {
    if (G) dongNgay();
    if (!d) {
      d = document.createElement('dialog'); d.id = 'arCau'; d.className = 'cl'; d.setAttribute('aria-label', 'Sân cầu lông'); document.body.appendChild(d);
      d.addEventListener('cancel', (e) => { e.preventDefault(); if (!G) return; if (G.pha === 'chon' || G.pha === 'het') dong(); else if (G.pha === 'nghi') tiep(); else tamDung(); });
      d.addEventListener('click', bam); d.addEventListener('pointerdown', chamXuong); d.addEventListener('pointermove', chamKeo); ['pointerup', 'pointercancel'].forEach((t) => d.addEventListener(t, chamNhac));
    }
    d.innerHTML = khungHtml();
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    document.documentElement.classList.add('tq-mo');
    const c = (A.profile().cau) || {};
    G = { xong: (o && o.xong) || null, pha: 'chon', chon: Object.assign({ muc: 'de', san: 'nha', dich: 5 }, c.chon), V: null, P: null, F: null, T: null, phim: new Set(), tay: null, raf: 0, t0: 0, cham: 1, chamT: 0, gio: [0, 0], cho: 0, hen: [], cu: 0 };
    if (!K.SAN[G.chon.san] || !K.daMo(A.profile(), G.chon.san)) G.chon.san = 'nha';
    if (!K.MUC[G.chon.muc]) G.chon.muc = 'de'; if (!K.DIEM.includes(G.chon.dich)) G.chon.dich = 5;
    datCho(); dungSan(); veChon(); chay(); const v = d.querySelector('[data-lam="vao"]'); if (v && !v.disabled) v.focus({ preventScroll: true });
    return true;
  }
  function dongNgay() { if (!G) return; cancelAnimationFrame(G.raf); if (G.V) G.V.bo(); const x = G; G = null; if (d.open) { if (d.close) d.close(); else d.removeAttribute('open'); } d.innerHTML = ''; document.documentElement.classList.remove('tq-mo'); return x; }
  function dong() { const x = dongNgay(); if (x && x.xong) x.xong(); }

  /** Dựng sân đang chọn: 3D nếu máy vẽ được, không thì tranh. Đổi sân thì dựng lại. */
  let luot = 0;
  function dungSan(tranh) {
    const me = G, so = ++luot, SAN = global.EduArenaSan, ba = !tranh && !G.tranh && SAN && SAN.co3D && SAN.co3D();
    if (G.V) { G.V.bo(); G.V = null; }
    $('tai').hidden = false; $('tai').textContent = 'Đang dựng ' + K.SAN[G.chon.san].ten.toLowerCase();
    const o = { khung: $('canh'), san: G.chon.san, canh: SAN && SAN.canhNay ? SAN.canhNay() : null, em: BC.lookOf(A.profile(), A.nickName()), ban: BC.norm(BAN[G.chon.muc]), yen: reduced(),
      cham: (ly) => { if (G !== me || so !== luot) return; me.tranh = true; if (ly) dungSan(true); } };
    const nap = ba ? SAN.tai3D(['nen', 'nguoi', 'cay', 'canh', 'cau']).then((S3) => S3.cau3(o)) : global.EduLazyLoad.loadScripts(['js/arena/arena-cau-tranh.js']).then(() => global.EduArenaCauTranh(o));
    nap.then((V) => {
      if (!V) return; if (G !== me || so !== luot) { V.bo(); return; }
      G.V = V; V.goc(gocNay()); V.co(); $('tai').hidden = true; d.classList.toggle('is-tranh', !V.ba); G.veLai = true;
    }).catch((e) => { console.warn('[Sân cầu lông]', e && e.message); if (G !== me || so !== luot) return; if (ba) { me.tranh = true; dungSan(true); } else $('tai').textContent = 'Máy chưa dựng được sân. Em tải lại trang rồi thử lại.'; });
  }
  const gocNay = () => ({ chon: 'cho', het: 'cho', hoi: 'hoi', nghi: G.truoc === 'hoi' ? 'hoi' : 'choi' }[G.pha] || 'choi');
  function datPha(p) {
    G.pha = p; d.dataset.pha = p; if (G.V) G.V.goc(gocNay()); const choi = p === 'giao' || p === 'bay' || p === 'xong';
    $('phim').hidden = !choi; $('bang').hidden = p === 'chon' || p === 'het'; d.querySelector('[data-lam="dung"]').hidden = !choi && p !== 'hoi'; $('gio').hidden = !choi || !$('gio').dataset.co; G.veLai = true; G.dungHinh = 0;
    d.querySelector('[data-lam="thoat"]').hidden = p !== 'chon' && p !== 'het';
    if (!choi) { G.phim.clear(); G.tay = null; }
  }
  const hop = (html, cls) => { const h = $('hop'); h.className = 'cl-hop ' + (cls || ''); h.innerHTML = html; h.hidden = !html; h.scrollTop = 0; return h; };

  // ============================================================
  // MÀN CHỌN
  // ============================================================
  function veChon() {
    datPha('chon'); $('goi').hidden = $('meo').hidden = true; $('noi').innerHTML = '';
    const p = A.profile(), c = p.cau || {}, x = G.chon, src = A.deckSource(), n = src.questions ? boCau().length : 0, lu = global.EduArenaHoc.luotNay(A);
    const o = (nhom, id, ten, chu, khoa) => `<button type="button" role="radio" aria-checked="${x[nhom] == id}" data-chon="${nhom}.${id}" ${khoa ? 'disabled' : ''}><b>${esc(ten)}</b><small>${esc(khoa || chu)}</small></button>`;
    hop(`<h2>Sân cầu lông</h2>
      <p class="cl-luat">Mỗi pha cầu bắt đầu bằng một câu hỏi. <b>Trả lời đúng thì em giao cầu</b>, sai thì bạn giao. Chỉ bên giao cầu mới ghi được điểm.</p>
      <h3 id="clH1">Đấu với</h3><div class="cl-o" role="radiogroup" aria-labelledby="clH1">${Object.keys(K.MUC).map((m) => o('muc', m, K.MUC[m].ten, K.MUC[m].chu + (c.muc && c.muc[m] ? `, em thắng ${c.muc[m]} trận` : ''))).join('')}</div>
      <h3 id="clH2">Sân</h3><div class="cl-o cl-o4" role="radiogroup" aria-labelledby="clH2">${Object.keys(K.SAN).map((s) => o('san', s, K.SAN[s].ten, K.SAN[s].chu, K.daMo(p, s) ? '' : `Mở khi thắng ${K.SAN[s].mo} trận, em có ${c.thang || 0}`)).join('')}</div>
      <div class="cl-cuoi"><div class="cl-diem" role="radiogroup" aria-label="Điểm cần chạm">${K.DIEM.map((v) => `<button type="button" role="radio" aria-checked="${x.dich === v}" data-chon="dich.${v}">${v} điểm</button>`).join('')}</div>
        <button type="button" class="cl-chinh" data-lam="vao" ${n < 3 || (lu && !lu.con) ? 'disabled' : ''}>Vào sân</button></div>
      <p class="cl-bo">${!src.questions ? 'Đang tải câu hỏi.' : n < 3 ? 'Bộ câu này có ít câu chọn đáp án. Em vào Phòng Tin học đổi bộ khác rồi quay lại.' : `Câu hỏi: <b>${esc(src.title || 'bộ đang chọn')}</b>, ${n} câu. Đổi bộ câu ở Phòng Tin học.${global.EduArenaHoc.chuLuot(lu)}`}</p>`, 'is-chon');
    if (!src.questions) setTimeout(() => { if (G && G.pha === 'chon') veChon(); }, 900);
  }
  let nhoBo = null;
  function boCau() { const q = A.deckSource().questions; if (!q) return []; if (!nhoBo || nhoBo.q !== q) nhoBo = { q, n: C.buildDeck(q, A.rng, 0, ['choice']) }; return nhoBo.n; }
  function chon(k, v) {
    A.sfx('click'); const cu = G.chon[k]; G.chon[k] = k === 'dich' ? +v : v; luuChon(); const f = `[data-chon="${k}.${v}"]`; veChon(); const el = d.querySelector(f); if (el) el.focus();
    if (cu !== G.chon[k] && k !== 'dich') dungSan();
  }
  function luuChon() { const p = A.profile(); p.cau = Object.assign({ tran: 0, thang: 0, chuoi: 0, dai: 0, muc: {} }, p.cau, { chon: Object.assign({}, G.chon) }); A.save(); }

  // ============================================================
  // TRẬN
  // ============================================================
  function vaoTran() {
    const bo = C.buildDeck(A.deckSource().questions, A.rng, 0, ['choice']); if (bo.length < 3) return;
    const H = global.EduArenaHoc, lu = H.luotNay(A), p = A.profile(); if (lu && !lu.con) { veChon(); return; } /* hết lượt ra sân */
    G.bo = bo; G.T = K.tranMoi({ muc: G.chon.muc, san: G.chon.san, dich: G.chon.dich, soCau: bo.length }); G.T.thu = K.thuThach(G.T, (p.cau && p.cau.thu) || 0); if (lu) H.ghiTran(p, A.today()); H.onTruoc(G.T, p, bo); A.save(); G.luc = Date.now(); G.cu = 0; hop(''); datCho(); A.sfx('go'); hoi();
  }
  /** Mọi người về chỗ, cầu chưa bay. */
  function datCho() {
    const n = (z) => ({ x: 0, z, y: 0, vx: 0, vz: 0, nga: 0, khoa: 0, hen: null, ke: null });
    G.P = { em: n(2.9), ban: n(-2.9), cau: { x: 0, y: 1, z: 0, hien: false }, roi: null, vong: null, gio: G.gio }; G.F = null;
  }
  function veBang() {
    const T = G.T, o = (ai, ten, diem) => `<div class="cl-doi is-${ai}${T.giao === ai ? ' is-giao' : ''}"><span>${esc(ten)}</span><b>${diem}</b></div>`;
    $('bang').innerHTML = `${o('em', 'Em', T.em)}<p>Chạm ${T.dich}<br><small>Câu ${Math.min(T.cau + (G.pha === 'hoi' && !G.daTra ? 1 : 0), T.toiDa)}/${T.toiDa}</small><small class="cl-luot" data-luot></small></p>${o('ban', K.MUC[T.muc].ten, T.ban)}`;
    veLuot(); const b = d.querySelector('[data-danh="dap"] small'); b.innerHTML = T.suc ? `Đập mạnh${'<i></i>'.repeat(T.suc)}` : 'Mạnh khi cầu ở cao';
  }
  /** Số lần chạm cầu của pha đang đánh, hiện từ lần thứ 3: pha càng dài càng hồi hộp. */
  function veLuot() { const el = d.querySelector('[data-luot]'); if (el) el.textContent = G.cu >= 3 && (G.pha === 'bay' || G.pha === 'xong') ? `Pha cầu: ${G.cu} lần chạm` : ''; }
  /** Thử thách vừa đạt giữa trận: báo một lần, góc trái dưới bảng điểm. */
  function kiemTT() {
    const T = G.T; if (!T || !T.thu) return; const x = T.thu.find((v) => !v.bao && K.tienDo(T, v, false).dat); if (!x) return;
    x.bao = true; global.EduArenaHoc.baoThu($('dat'), x.ten); G.datT = 2.8; A.sfx('sparkle');
  }
  const ttHtml = (T, het, tieuDe) => global.EduArenaHoc.thuHtml(T.thu.map((x) => { const t = K.tienDo(T, x, het); return { ten: x.ten, dat: t.dat, tien: x.id === 'giu' ? (t.co ? `Bạn đã ghi ${t.co}` : het ? 'Chưa đủ 4 câu' : 'Đang giữ') : x.id === 'tl' ? (het ? (T.log.length < 4 ? 'Chưa đủ 4 câu' : `Được ${t.co}%`) : `Đang ${t.co}%`) : `${t.co}/${x.can}` }; }), het, tieuDe);
  function veGio() {
    const [x, z] = G.gio, v = Math.hypot(x, z), el = $('gio'); el.dataset.co = v > .25 ? '1' : '';
    el.hidden = v <= .25; el.innerHTML = v > .25 ? `<svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true" style="transform:rotate(${(Math.atan2(z, x) * 180 / Math.PI).toFixed(0)}deg)"><path d="M5 20h25M21 10l11 10-11 10" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Gió ${v < .9 ? 'nhẹ' : v < 1.5 ? 'vừa' : 'mạnh'}</span>` : '';
  }

  // ── Câu hỏi ──
  function hoi() {
    const T = G.T; T.giao = ''; datPha('hoi'); datCho(); $('goi').hidden = $('meo').hidden = true; veBang();
    const H = global.EduArenaHoc, c = H.chonCau(T, G.bo), q = G.q = c.q, n = H.chuoi(T); G.qLuc = Date.now();
    const h = hop(`<p class="cl-so">Câu ${T.cau + 1}. ${c.on ? 'Ôn lại câu em sai ở trận trước. ' : c.lai ? 'Hỏi lại câu em trả lời sai lúc nãy. ' : ''}Đúng thì em giao cầu.${n >= 2 ? ` <b class="cl-chuoi">Đúng liền ${n} câu</b>` : ''}</p><p class="cl-cau">${esc(q.text).replace(/\s+—\s+(?=[^—]*$)/, '\n')}</p>${q.img ? `<img class="cl-anh" src="${esc(q.img)}" alt="">` : ''}
      ${T.cau === 0 && T.thu ? ttHtml(T, false) : ''}<div class="cl-da">${q.options.map((x, i) => `<button type="button" data-da="${i}"><i>${CHU[i]}</i><span>${esc(x)}</span></button>`).join('')}</div><div class="cl-kq" data-kq role="status" aria-live="assertive"></div>`, 'is-hoi');
    h.tabIndex = -1; h.focus({ preventScroll: true }); G.doc = H.moCau(h, q); // không đặt vào đáp án A, kẻo viền chọn trông như gợi ý
  }
  function traLoi(i) {
    if (G.pha !== 'hoi' || G.daTra || (G.doc && !G.doc.xong())) return; const q = G.q, T = G.T, dung = i === q.correctIdx; G.daTra = true;
    T.log.push({ q, ok: dung, chosen: i }); K.traLoi(T, dung); A.sfx(dung ? 'correct' : 'wrong'); veBang(); if (T.thu) global.EduArenaHoc.moiThu($('hop'), ttHtml(T, false, false));
    d.querySelectorAll('[data-da]').forEach((b, k) => { b.disabled = true; if (k === q.correctIdx) b.className = 'is-dung'; else if (k === i) b.className = 'is-sai'; });
    const kq = d.querySelector('[data-kq]'), ban = K.MUC[T.muc].ten;
    if (dung) { kq.innerHTML = `<b>Đúng. Em giao cầu${T.suc ? `, có ${T.suc} cú đập mạnh` : ''}.</b>${T.ep ? ` <span class="cl-ep">Đúng liền ${T.chuoi} câu: ${esc(ban)} bị dồn, phản xạ chậm hơn ở pha này.</span>` : ''}`; kiemTT(); henGio(vaoPha, T.ep ? 1700 : 1100); return; }
    const lai = global.EduArenaHoc.ghiSai(T, q); kq.innerHTML = `<b>Chưa đúng, ${esc(ban)} giao cầu.</b> Đáp án là <em>${esc(q.options[q.correctIdx])}</em>.${q.expl ? ` ${esc(q.expl)}` : ''}${lai ? ' Câu này sẽ được hỏi lại.' : ''}<button type="button" class="cl-chinh" data-lam="tiepcau">Ra đỡ cầu</button>`;
    const b = kq.querySelector('button'); b.scrollIntoView({ block: 'nearest' }); global.EduArenaHoc.choDoc(b);
  }
  /** Hẹn giờ theo vòng vẽ: tạm dừng thì đồng hồ cũng dừng. */
  const henGio = (f, ms) => { G.hen.push({ f, t: ms / 1000 }); };

  const chamTay = () => global.matchMedia('(pointer: coarse)').matches;

  // ── Pha cầu ──
  function vaoPha() {
    G.daTra = false; hop(''); G.gio = K.gioCua(G.T.san, A.rng); datCho(); datPha('giao'); veGio(); G.cu = 0; G.cho = 0;
    const em = G.T.giao === 'em', P = G.P, ben = (G.T.em + G.T.ban) % 2 ? -1 : 1; // điểm chẵn giao bên phải, lẻ bên trái
    P.em.x = ben * (em ? .8 : .5); P.em.z = em ? 2.1 : 3.0; P.ban.x = -ben * (em ? .5 : .8); P.ban.z = em ? -3.0 : -2.1; if (G.V && G.V.vao) G.V.vao();
    const dq = K.diemQuyet(G.T), ten = K.MUC[G.T.muc].ten; d.classList.toggle('is-quyet', !!dq);
    goi(dq ? 'Điểm quyết định' : em ? 'Em giao cầu' : `${ten} giao cầu`, dq === 'em' ? 'Em giao cầu, ghi điểm này là thắng trận' : dq ? `${ten} giao cầu, em đỡ được là giữ trận` : em ? (chamTay() ? 'Bổng: giao cao. Bỏ nhỏ: giao ngắn' : 'Bấm A giao cao, S giao ngắn') : 'Chuẩn bị đỡ', dq ? 1900 : 1500); if (dq) A.sfx('tick'); if (document.activeElement && document.activeElement !== d) document.activeElement.blur();
    meo();
  }
  function meo() { const c = A.profile().cau || {}, el = $('meo'); el.hidden = (c.tran || 0) > 1 || G.T.pha > 2; el.innerHTML = chamTay() ? 'Kéo nửa trái màn hình để chạy. Vòng tròn thu sát chân em thì bấm nút đánh.' : 'Mũi tên để chạy tới vòng vàng. Vòng tròn thu sát chân em thì bấm <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>, giữ mũi tên để chọn hướng.'; }
  function goi(to, nho, ms) { const g = $('goi'); g.innerHTML = `<b>${esc(to)}</b>${nho ? `<span>${esc(nho)}</span>` : ''}`; g.hidden = false; g.classList.remove('is-moi'); void g.offsetWidth; g.classList.add('is-moi'); G.goiT = (ms || 1600) / 1000; }
  function noi(chu, x, y, z, loai) { if (!G.V || G.pha === 'chon') return; const q = G.V.chieu(x, y, z), e = document.createElement('b'); e.textContent = chu; e.className = 'is-' + (loai || 'tot'); e.style.cssText = `left:${kep(q.x, 40, G.V.w - 40).toFixed(0)}px;top:${kep(q.y, 70, G.V.h - 60).toFixed(0)}px`; $('noi').appendChild(e); setTimeout(() => e.remove(), 900); }

  const khac = (ai) => (ai === 'em' ? 'ban' : 'em'), phiaOf = (ai) => (ai === 'em' ? 1 : -1), laMay = (ai) => ai === 'ban' || G.pha === 'chon';
  /** Quả cầu rời vợt của ai. dg: đường bay đã tính. */
  function roiVot(ai, dg, kieu, manh) {
    G.F = { d: dg, i: 0, tu: ai, kieu, manh: !!manh }; G.cu++; const N = G.P[khac(ai)]; N.hen = null; N.ke = null; N.khoa = 0; G.P[ai].hen = null; G.P[ai].ke = null;
    if (laMay(khac(ai))) { const M = K.MUC[mucNay()]; const ep = G.pha !== 'chon' && G.T && G.T.ep; N.ke = { doi: M.nghi * (.7 + A.rng() * .6) * (dg.v0 > 19 ? 1.25 : 1) * (ep ? 1.35 : 1), cao: A.rng() < M.dap + .1 ? 2.1 : 1.45, hong: G.pha !== 'chon' && (K.banHong(mucNay(), G.cu, dg.v0, A.rng) || (ep && A.rng() < .07)) }; }
    if (G.pha === 'bay') veLuot();
  }
  const mucNay = () => (G.pha === 'chon' ? 'vua' : G.T.muc);
  function giaoCau(ai, nut, huong) {
    const N = G.P[ai], ph = phiaOf(ai), ngan = nut === 'nho', p = [N.x + .22 * ph, .92, N.z - .32 * ph], ben = -Math.sign(N.x) || 1;
    const dich = [kep(ben * (.95 + A.rng() * .5) + (huong ? huong[0] * .6 : 0), -K.RONG + .25, K.RONG - .25), -ph * (ngan ? K.GIAO + .35 + A.rng() * .3 : 4.2 + A.rng() * .55)], kieu = ngan ? 'giaongan' : 'giaocao';
    if (G.V) G.V.danh(ai, kieu, .02); tieng(kieu); if (G.pha === 'giao') datPha('bay'); roiVot(ai, K.danh(p, dich, kieu, G.gio), kieu); if (G.V) G.V.no(...p, .6);
  }
  function tieng(k, chat) { A.sfx(k === 'dap' ? 'critical' : chat === 'dep' ? 'sparkle' : 'flip'); }
  /** Chạm cầu ở mẫu i của đường bay. cu = { nut, huong, chat, lao }. */
  function chamCau(ai, i, cu) {
    const N = G.P[ai], ph = phiaOf(ai), p = G.F.d.ds[Math.min(i, G.F.d.ds.length - 1)].slice(); p[1] = Math.max(.15, p[1]);
    const c = K.chonCu(cu.nut, p[1], p[2], ph, cu.huong, cu.chat, A.rng); let manh = false;
    if (ai === 'em' && c.kieu === 'dap' && G.T && G.T.suc && cu.chat !== 'yeu') { manh = true; G.T.suc--; c.manh *= 1.22; veBang(); }
    if (cu.ra) c.dich = [c.dich[0] * 1.2, -ph * (K.DAI + .55)];
    const dg = cu.luoi ? K.bay(p, [0, .3, -ph * 9], G.gio) : K.danh(p, c.dich, c.kieu, G.gio, c.manh);
    roiVot(ai, dg, c.kieu, manh); tieng(c.kieu, cu.chat); if (cu.lao) N.nga = .75;
    if (G.V) { G.V.no(p[0], p[1], p[2], manh ? 2 : c.kieu === 'dap' ? 1.5 : cu.chat === 'dep' ? 1.2 : .7); if (c.kieu === 'dap') G.V.rung(manh ? .26 : .14); }
    if (ai === 'em' && G.T) { if (cu.chat === 'dep') { G.T.dep++; G.dung = .045; kiemTT(); } noi(cu.chat === 'dep' ? 'Đẹp' : cu.chat === 'tot' ? K.KIEU[c.kieu].ten : cu.lao ? 'Cứu cầu' : cu.som ? 'Hơi sớm' : 'Hơi muộn', p[0], p[1] + .5, p[2], cu.chat); }
    else if (G.pha === 'bay' && c.kieu === 'dap') noi('Đập', p[0], p[1] + .5, p[2], 'ban');
  }

  /** Em bấm nút đánh. */
  function danh(nut) {
    if (!G || !G.V) return; const N = G.P.em;
    if (G.pha === 'giao') { if (G.T.giao === 'em' && G.cho > .35) giaoCau('em', nut, huong()); return; }
    if (G.pha !== 'bay' || !G.F || G.F.tu === 'em' || N.hen || N.khoa > 0 || N.nga > 0) return;
    const F = G.F, q0 = K.diem(F.d, 0, N.x, N.z, 1), con = K.diem(F.d, F.i, N.x, N.z, 1);
    if (q0 && con) {
      const lech = (q0.i - F.i) * K.NHIP, chat = K.nhip(lech, G.T.muc);
      if (chat) { henDanh('em', Math.max(q0.i, Math.ceil(F.i)), { nut, chat, som: lech > 0 }); return; }
      if (lech > .85) return; // còn lâu cầu mới tới: bỏ qua, không phạt
      N.khoa = .34; G.V.danh('em', nut === 'dap' ? 'dap' : 'bong', .1); noi('Sớm quá', N.x, 1.9, N.z, 'yeu'); A.sfx('flip'); return;
    }
    // ngoài tầm với: lao người cứu cầu nếu còn kịp
    const xa = K.diem(F.d, F.i, N.x, N.z, 1, K.TAM_LAO), t = xa ? (xa.i - F.i) * K.NHIP : 9;
    if (xa && t < .55) henDanh('em', xa.i, { nut: 'bong', chat: A.rng() < .5 ? 'tot' : 'yeu', lao: true });
    else if (t > .85) return; else { N.khoa = .4; G.V.danh('em', 'thap', .1); noi('Ngoài tầm với', N.x, 1.9, N.z, 'yeu'); }
  }
  /** Đã chắc chắn chạm cầu: vung vợt trước .22 giây, người trượt vào sát chỗ đánh. */
  function henDanh(ai, i, cu) { G.P[ai].hen = Object.assign({ i, vung: false }, cu); }
  function huong() {
    let x = 0, y = 0; const f = G.phim; if (f.has('ArrowLeft')) x--; if (f.has('ArrowRight')) x++; if (f.has('ArrowUp')) y++; if (f.has('ArrowDown')) y--;
    if (G.tay) { x = kep(G.tay.dx / 46, -1, 1); y = kep(-G.tay.dy / 46, -1, 1); } return [x, y];
  }

  // ── Chạy ──
  function chayToi(N, x, z, v, dt) {
    const dx = x - N.x, dz = z - N.z, k = Math.hypot(dx, dz), toc = k < .04 ? 0 : Math.min(v, k * 7); const m = 1 - Math.exp(-dt * 12);
    N.vx += ((k ? dx / k : 0) * toc - N.vx) * m; N.vz += ((k ? dz / k : 0) * toc - N.vz) * m;
  }
  function buocNguoi(ai, dt) {
    const N = G.P[ai], F = G.F, ph = phiaOf(ai), don = F && F.tu !== ai && G.pha !== 'xong', M = K.MUC[mucNay()]; N.khoa -= dt; if (N.nga > 0) N.nga -= dt;
    if (N.hen && F) {
      const q = F.d.ds[Math.min(N.hen.i, F.d.ds.length - 1)], con = Math.max(0, (N.hen.i - F.i) * K.NHIP);
      const gx = q[0] - .30 * ph, gz = q[2] + .28 * ph, x = Math.hypot(gx - N.x, gz - N.z), can = Math.max(0, x - (N.hen.lao ? .55 : .18)); // tay phải cầm vợt: đứng lệch trái cầu một chút
      if (con > .02 && can > 0) { const v = can / con; N.vx = (gx - N.x) / x * v; N.vz = (gz - N.z) / x * v; } else { N.vx *= .8; N.vz *= .8; }
      N.y = q[1] > 1.78 && con < .3 ? Math.sin(kep(1 - con / .3, 0, 1) * Math.PI / 2) * Math.min(.55, q[1] - 1.72) : N.y;
      if (!N.hen.vung && con <= .22) { N.hen.vung = true; if (G.V) G.V.danh(ai, N.hen.lao ? 'lao' : dangCu(N.hen.nut, q[1]), con); }
    } else {
      N.y = Math.max(0, N.y - dt * 3.2);
      if (N.nga > 0) { N.vx *= .86; N.vz *= .86; }
      else if (laMay(ai)) {
        if (don && N.ke) { N.ke.doi -= dt; if (N.ke.doi <= 0) mayDon(ai, N, F, ph, M, dt); else { N.vx *= .9; N.vz *= .9; } }
        else if (G.pha !== 'giao') chayToi(N, 0, ph * 2.9, M.chay * .75, dt); else { N.vx *= .8; N.vz *= .8; }
      } else {
        const h = huong(), k = Math.hypot(h[0], h[1]), m = 1 - Math.exp(-dt * 14);
        if (G.pha === 'giao') { N.vx *= .8; N.vz *= .8; }
        else if (k > .15) { const v = M.em * Math.min(1, k); N.vx += (h[0] / k * v - N.vx) * m; N.vz += (-h[1] / k * v - N.vz) * m; }
        else if (M.do && don) { const c = K.choDon(F.d, F.i, 1, 1.5); chayToi(N, c.x, c.z, M.em * M.do, dt); }
        else if (M.do && G.pha === 'bay') chayToi(N, 0, 2.9, 2.4 * M.do, dt); else { N.vx += -N.vx * m; N.vz += -N.vz * m; }
      }
    }
    N.x = kep(N.x + N.vx * dt, -K.RONG - 1, K.RONG + 1); N.z = ph * kep(N.z * ph + N.vz * ph * dt, .42, K.DAI + 1);
  }
  const dangCu = (nut, y) => (nut === 'dap' ? (y > 1.72 ? 'dap' : y > .85 ? 'tat' : 'day') : y < 1 ? 'nang' : nut === 'nho' ? 'nho' : 'bong');
  /** Bạn máy đón cầu: chọn điểm cao nhất còn chạy kịp, tới nơi thì đánh. */
  function mayDon(ai, N, F, ph, M, dt) {
    let c = null; for (const y of [N.ke.cao, 1.3, .75, .3]) { c = K.choDon(F.d, F.i, ph, y); if (Math.hypot(c.x - N.x, c.z - N.z) - .5 <= M.chay * (c.i - F.i) * K.NHIP) break; }
    if (G.pha !== 'chon' && !K.trong(F.d.roi, ph) && G.T.muc !== 'de' && Math.abs(F.d.roi[1]) + Math.abs(F.d.roi[0]) > K.DAI + .5) { N.vx *= .9; N.vz *= .9; return; } // cầu ra ngoài: để rơi
    chayToi(N, c.x, c.z, M.chay, dt);
    const con = (c.i - F.i) * K.NHIP, q = K.diem(F.d, Math.max(F.i, c.i - 3), N.x, N.z, ph, 1.05);
    if (con <= .24 && q) {
      const e = G.P[khac(ai)], b = K.banChon(mucNay(), F.d.ds[q.i], e.x * ph * -1, Math.abs(e.z), G.cu, A.rng), h = [b.huong[0] * (ph < 0 ? 1 : 1), b.huong[1]];
      if (ph < 0) h[0] = Math.abs(b.huong[0]) * (Math.abs(e.x) > .3 ? -Math.sign(e.x) : Math.sign(b.huong[0]) || 1); // đánh vào phía sân em đang bỏ trống
      const r = A.rng(); henDanh(ai, q.i, { nut: b.nut, huong: h, chat: b.chat, truot: N.ke.hong && r < .4, luoi: N.ke.hong && r >= .4 && r < .7, ra: N.ke.hong && r >= .7 });
    } else if (con < .05 && M.hiem > .5 && !N.ke.lao) { N.ke.lao = true; const x = K.diem(F.d, F.i, N.x, N.z, ph, K.TAM_LAO); if (x && A.rng() < M.hiem * .6) henDanh(ai, x.i, { nut: 'bong', huong: [0, 0], chat: 'yeu', lao: true }); }
  }

  // ── Một nhịp trò chơi ──
  function buoc(dt) {
    const P = G.P, F = G.F;
    if (G.pha === 'giao') {
      G.cho += dt; const ai = G.T.giao, N = P[ai], ph = phiaOf(ai); Object.assign(P.cau, { hien: true, bay: false, x: N.x - .16 * ph, y: .98, z: N.z - .34 * ph, vx: 0, vy: -1, vz: 0, manh: false, toc: 0 });
      if (ai === 'ban' ? G.cho > 1.5 : G.cho > 9) giaoCau(ai, A.rng() < .35 ? 'nho' : 'bong', null); // em để quá 9 giây thì cầu tự giao
    } else if (G.pha === 'chon' && !F) { P.ban.x = .6; P.ban.z = -2.2; giaoCau('ban', 'bong', null); return; }
    if (G.F) {
      const f = G.F, D = f.d.ds; f.i += dt / K.NHIP;
      for (const ai of ['em', 'ban']) { const N = P[ai]; if (N.hen && f === G.F && f.tu !== ai && f.i >= N.hen.i) { const h = N.hen; N.hen = null; if (h.truot) { N.khoa = 9; N.ke = null; continue; } chamCau(ai, h.i, { nut: h.nut, huong: ai === 'em' && G.pha !== 'chon' ? huong() : h.huong, chat: h.chat, lao: h.lao, som: h.som, luoi: h.luoi, ra: h.ra }); break; } }
      const g = G.F, i = Math.min(g.i, g.d.ds.length - 1), a = Math.floor(i), b = Math.min(a + 1, g.d.ds.length - 1), u = i - a, p = g.d.ds[a], q = g.d.ds[b], o = g.d.ds[Math.max(0, b - 1)];
      Object.assign(P.cau, { hien: true, bay: g.i < g.d.ds.length - 1, x: p[0] + (q[0] - p[0]) * u, y: Math.max(.05, p[1] + (q[1] - p[1]) * u), z: p[2] + (q[2] - p[2]) * u, vx: q[0] - o[0], vy: q[1] - o[1], vz: q[2] - o[2], manh: g.manh, toc: Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2]) / K.NHIP });
      void D; void F;
      const con = (g.d.ds.length - 1 - g.i) * K.NHIP; P.roi = g.tu === 'ban' && con > 0 && G.pha === 'bay' ? { x: g.d.roi[0], z: g.d.roi[1], t: con, ngoai: !K.trong(g.d.roi, 1) } : null;
      P.vong = null; if (G.pha === 'bay' && g.tu === 'ban' && !P.em.hen) { const c = K.diem(g.d, 0, P.em.x, P.em.z, 1), l = c ? (c.i - g.i) * K.NHIP : 9; if (l < .95 && l > -.22) P.vong = { con: Math.max(-.1, l), chat: K.nhip(l, G.T.muc) }; }
      if (g.i >= g.d.ds.length - 1 && G.pha !== 'xong') roiDat(g);
    }
    buocNguoi('em', dt); buocNguoi('ban', dt);
  }
  function roiDat(g) {
    if (G.pha === 'chon') { G.F = null; G.P.cau.hien = false; return; }
    const T = G.T, nhan = khac(g.tu), vao = !g.d.cham && K.trong(g.d.roi, phiaOf(nhan)), thang = vao ? g.tu : nhan, ban = K.MUC[T.muc].ten, r = K.xongPha(T, thang, G.cu); G.P.roi = G.P.vong = null; G.P.em.hen = G.P.ban.hen = null; datPha('xong'); veBang(); d.classList.remove('is-quyet'); kiemTT();
    const ten = (ai) => (ai === 'em' ? 'Em' : ban);
    goi(g.d.cham ? `${ten(g.tu)} đánh vướng lưới` : vao ? (g.tu === 'em' ? (g.kieu === 'dap' ? 'Đập trúng sân' : 'Cầu rơi trong sân') : `${ban} ghi cầu trong sân`) : `${ten(g.tu)} đánh ra ngoài`,
      r.diem ? `${ten(r.diem)} được 1 điểm, ${T.em} : ${T.ban}` : thang === 'em' ? 'Em thắng pha này nhưng bạn giao cầu nên chưa tính điểm' : `${ban} thắng pha này, em giao cầu nên không mất điểm`, 2300);
    if (vao && g.tu === 'em' && g.kieu === 'dap') { G.cham = .35; G.chamT = .5; }
    A.sfx(r.diem === 'em' ? 'cheer' : thang === 'em' ? 'correct' : 'boom'); if (G.V) { G.V.dien(thang, 'mung', 1500); G.V.dien(khac(thang), g.d.cham || !vao ? 'so' : 'trung', 1100); G.V.voTay(thang); }
    henGio(() => (r.het ? ketThuc() : hoi()), 2300);
  }

  // ============================================================
  // KẾT THÚC
  // ============================================================
  function ketThuc() {
    const T = G.T, p = A.profile(), r = K.ghi(p, T), sai = T.log.filter((x) => !x.ok), ban = K.MUC[T.muc].ten; A.addDaily(T.dung); global.EduArenaHoc.ghiDungChoi(p, A.today(), T.dung); global.EduArenaHoc.nhoSai(p, T.log); const lu = global.EduArenaHoc.luotNay(A); let so = null;
    try { so = A.toBook(A.nickName(), T.log, 'Sân cầu lông'); } catch (e) { /* chưa có sổ tay thì thôi */ }
    try { const n = T.log.length, tl = n ? Math.round(T.dung / n * 100) : 0; global.EduGamification && global.EduGamification.recordGameSession('arena-cau', { score: tl, scoreType: 'percent', accuracy: tl, correctAnswers: T.dung, wrongAnswers: n - T.dung, durationSec: Math.round((Date.now() - G.luc) / 1000), showReward: false }); } catch (e) { /* phần thêm */ }
    A.save(); A.refreshWallet(); datCho(); datPha('het'); $('goi').hidden = $('meo').hidden = true; $('noi').innerHTML = ''; A.sfx(r.kq === 'thang' ? 'win' : 'match');
    if (G.V) { G.V.dien(r.kq === 'thua' ? 'ban' : 'em', 'mung', 4000); G.V.voTay('em'); }
    const s = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
    hop(`<h2>${r.kq === 'thang' ? `Em thắng ${esc(ban)}` : r.kq === 'thua' ? `${esc(ban)} thắng trận này` : 'Hai bạn hoà nhau'}</h2><p class="cl-ti">${T.em} <i>:</i> ${T.ban}</p>
      <div class="cl-tk">${s(`${T.dung}/${T.log.length}`, 'câu đúng')}${s(T.dai, 'lần chạm cầu ở pha dài nhất')}${s(T.dep, 'cú đánh đúng nhịp')}${s('+' + r.xu, `xu, đang có ${p.coins}`)}</div>
      ${T.thu ? ttHtml(T, true, `Thử thách trận: đạt ${r.tt.filter((x) => x.dat).length}/${r.tt.length}`) : ''}${r.ky.length ? `<p class="cl-ky">Kỷ lục mới của em: ${r.ky.map(([k, v]) => ({ dai: `pha cầu ${v} lần chạm`, lien: `đúng liền ${v} câu`, tl: `đúng ${v}% số câu` }[k])).join(', ')}.</p>` : ''}
      ${r.moi.length ? `<p class="cl-mo">Em vừa mở sân mới: <b>${r.moi.map((x) => K.SAN[x].ten).join(', ')}</b></p>` : ''}${r.kq === 'thang' && T.muc !== 'kho' ? `<p class="cl-luat">Thử đấu với ${T.muc === 'de' ? K.MUC.vua.ten : K.MUC.kho.ten} xem sao.</p>` : r.kq === 'thua' && T.dung / T.log.length < .6 ? '<p class="cl-luat">Đúng nhiều câu hơn thì em được giao cầu nhiều hơn, dễ ghi điểm hơn.</p>' : ''}
      ${lu && !lu.con ? `<p class="cl-luat">${global.EduArenaHoc.chuLuot(lu).trim()}</p>` : ''}<div class="cl-nut"><button type="button" class="cl-chinh" data-lam="lai" ${lu && !lu.con ? 'disabled' : ''}>Đấu tiếp</button><button type="button" class="cl-phu" data-lam="doi">Đổi bạn, đổi sân</button></div>
      ${A.bookNoteHtml(so)}${sai.length ? `<details class="ar-review" open>${A.reviewHtml(sai)}</details>` : ''}`, 'is-het');
    d.querySelector(lu && !lu.con ? '[data-lam="doi"]' : '[data-lam="lai"]').focus({ preventScroll: true });
  }

  // ============================================================
  // TẠM DỪNG, VÒNG VẼ
  // ============================================================
  function tamDung() {
    if (!G || !['giao', 'bay', 'xong', 'hoi'].includes(G.pha)) return; G.truoc = G.pha; G.giuHop = G.pha === 'hoi' ? [...$('hop').childNodes] : null; G.giuCls = $('hop').className; datPha('nghi');
    $('hop').replaceChildren(); hop(`<h2>Tạm dừng</h2><p class="cl-luat">Mũi tên: chạy và chọn hướng. A: Bổng. S: Bỏ nhỏ. D: Đập.<br>Bấm đúng lúc vòng tròn thu sát chân em thì cầu đi nhanh và chính xác. Cầu ngoài tầm với thì em tự lao người cứu.<br>Vòng rơi màu trắng là cầu sẽ ra ngoài, em có thể để cầu rơi.</p>${G.T && G.T.thu ? ttHtml(G.T, false) : ''}<div class="cl-nut"><button type="button" class="cl-chinh" data-lam="tiep">Chơi tiếp</button><button type="button" class="cl-phu" data-lam="bo">Bỏ trận</button></div>`, 'is-nghi');
    d.querySelector('[data-lam="tiep"]').focus();
  }
  function tiep() { if (!G || G.pha !== 'nghi') return; const t = G.truoc; if (G.giuHop) { const h = $('hop'); h.className = G.giuCls; h.replaceChildren(...G.giuHop); } else hop(''); datPha(t); veBang(); if (t !== 'hoi' && document.activeElement) document.activeElement.blur(); G.t0 = performance.now(); }
  function chay() {
    const me = G; G.t0 = performance.now();
    const k = (t) => {
      if (G !== me) return; G.raf = requestAnimationFrame(k); const thuc = Math.min(.25, Math.max(0, (t - G.t0) / 1000)); G.t0 = t; if (!G.V || document.hidden || G.pha === 'nghi' && !G.veLai) return;
      let dt = Math.min(.05, thuc); if (G.pha !== 'nghi') { G.hen = G.hen.filter((h) => { h.t -= dt; if (h.t <= 0) { h.t = 0; h.xong = true; } return true; }); const x = G.hen.filter((h) => h.xong); G.hen = G.hen.filter((h) => !h.xong); x.forEach((h) => h.f()); if (G !== me) return; }
      if (G.goiT > 0) { G.goiT -= dt; if (G.goiT <= 0) $('goi').hidden = true; } if (G.datT > 0) { G.datT -= thuc; if (G.datT <= 0) $('dat').hidden = true; }
      if (G.chamT > 0) { G.chamT -= dt; dt *= G.cham; if (G.chamT <= 0) G.cham = 1; } if (G.dung > 0) { G.dung -= thuc; dt *= .05; }
      const dongBo = G.pha === 'giao' || G.pha === 'bay' || G.pha === 'xong' || (G.pha === 'chon' && !reduced());
      if (dongBo) { let c = dt; while (c > 1e-6) { const b = Math.min(c, 1 / 60); buoc(b); c -= b; if (G !== me) return; } }
      // Đang đọc câu hỏi, tạm dừng: máy quay về chỗ xong thì ngừng vẽ, nền đứng yên
      if (!dongBo && G.pha !== 'het') { G.dungHinh += dt; if (G.dungHinh > 1.6 && !G.veLai) return; }
      if (G.pha === 'nghi') G.dungHinh = 9; G.P.thuc = thuc; G.V.khung(dt, G.P); if (G.pha === 'nghi' || G.dungHinh > .1) G.veLai = false;
    };
    G.raf = requestAnimationFrame(k);
  }

  // ============================================================
  // ĐIỀU KHIỂN
  // ============================================================
  function bam(e) {
    if (!G) return; const c = e.target.closest('[data-chon]'), a = e.target.closest('[data-da]'), l = e.target.closest('[data-lam]');
    if (c) { const [k, v] = c.dataset.chon.split('.'); chon(k, v); return; } if (a) { traLoi(+a.dataset.da); return; } if (!l) return;
    A.sfx('click'); const x = l.dataset.lam;
    if (x === 'vao' || x === 'lai') vaoTran(); else if (x === 'thoat') dong(); else if (x === 'dung') tamDung(); else if (x === 'tiep') tiep(); else if (x === 'bo') { G.hen = []; G.daTra = false; datCho(); veChon(); } else if (x === 'doi') { datCho(); veChon(); } else if (x === 'tiepcau') { l.disabled = true; vaoPha(); }
  }
  // Cảm ứng: nút đánh ăn ngay khi chạm; kéo ở chỗ trống nửa trái để chạy
  function chamXuong(e) {
    if (!G) return; const n = e.target.closest('[data-danh]'); if (n) { e.preventDefault(); danh(n.dataset.danh); return; }
    if ((G.pha === 'bay' || G.pha === 'giao') && !G.tay && e.pointerType !== 'mouse' && e.clientX < d.clientWidth * .6 && !e.target.closest('button')) G.tay = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  }
  function chamKeo(e) { if (G && G.tay && G.tay.id === e.pointerId) { G.tay.dx = e.clientX - G.tay.x; G.tay.dy = e.clientY - G.tay.y; } }
  function chamNhac(e) { if (G && G.tay && G.tay.id === e.pointerId) G.tay = null; }
  const PHIM = { KeyA: 'bong', KeyS: 'nho', KeyD: 'dap', Space: 'bong' };
  document.addEventListener('keydown', (e) => {
    if (!G || e.ctrlKey || e.metaKey || e.altKey) return; const choi = ['giao', 'bay', 'xong'].includes(G.pha);
    if (choi && /^Arrow/.test(e.key)) { e.preventDefault(); e.stopPropagation(); G.phim.add(e.key); return; }
    if (choi && PHIM[e.code]) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) danh(PHIM[e.code]); return; }
    if (e.code === 'KeyP' && !e.repeat) { if (G.pha === 'nghi') tiep(); else tamDung(); return; }
    if (G.pha === 'hoi' && !G.daTra) { const n = /^[1-6]$/.test(e.key) ? +e.key - 1 : /^Key[A-F]$/.test(e.code) ? e.code.charCodeAt(3) - 65 : -1; if (n >= 0 && n < G.q.options.length) { e.preventDefault(); traLoi(n); } }
  }, true);
  document.addEventListener('keyup', (e) => { if (G) G.phim.delete(e.key); }, true);
  global.addEventListener('blur', () => { if (G) { G.phim.clear(); G.tay = null; if (G.pha === 'bay' || G.pha === 'giao') tamDung(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && (G.pha === 'bay' || G.pha === 'giao')) tamDung(); });
  global.addEventListener('resize', () => { if (G && G.V) { G.V.co(); G.veLai = true; G.dungHinh = 0; } });

  document.addEventListener('click', (e) => { if (e.target.closest('[data-cau-long]')) global.EduArenaSan.moCau(); }); // nút ở Phòng Tin học
  // Link mở thẳng: arena.html?vao=cau
  if (new URLSearchParams(global.location.search).get('vao') === 'cau') global.addEventListener('load', () => global.EduArenaSan.moCau(), { once: true });
  global.EduArenaCau = { mo, dong, state: () => G };
})(window);
