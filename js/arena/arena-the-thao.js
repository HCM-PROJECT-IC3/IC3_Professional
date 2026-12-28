/* ============================================================
   js/arena/arena-the-thao.js — 4 môn thể thao ở Đấu trường: bóng rổ, nhảy dây (sân trường), sút phạt đền, chạy vượt rào (sân trường; sân bóng mini và đường chạy chuyển vào trong sân 12/2026).
   Mỗi lượt chơi mở đầu bằng một câu hỏi; trả lời đúng thì lượt đó dễ hơn. Luật: arena-tt-core.js. Hình: san3d/s3-the-thao.js (3D) hoặc arena-tt-tranh.js (máy yếu), nạp khi mở.
     EduArenaTT.mo({ mon, xong })   mon: 'ro' | 'day' | 'sut' | 'chay'; xong(): gọi khi em rời sân
   Phím: mũi tên và phím cách. Điện thoại: kéo nửa trái màn hình, nút lớn ở góc phải. Khung và bảng chữ dùng chung css/arena-cau.css.
   Câu hỏi lấy từ bộ em đang chọn ở Phòng Tin học; câu sai ghi vào Sổ tay câu sai. Kết quả lưu trên máy (profile.tt). 0 mạng, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.EduArena && global.EduArena.api, C = global.EduArenaCore, K = global.EduArenaTTCore, BC = global.EduArenaBanCore;
  if (!A || !C || !K || !BC) return;
  const esc = A.esc, kep = (v, a, b) => Math.max(a, Math.min(b, v)), CHU = 'ABCDEF';
  const reduced = () => { try { return global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }, chamTay = () => global.matchMedia('(pointer: coarse)').matches;
  const BAN = { de: 'duoi.a.congnghe.lencn', vua: 'dinh.c.theduc.bang', kho: 'ngan.c.truot' };
  // hua: ghi trên câu hỏi; dung, sai: lượt vừa được gì
  const LOI = {
    ro: { hua: 'Đúng thì em được ném 3 quả.', dung: 'Đúng. Em được ném 3 quả.', sai: 'Chưa đúng, em được ném 1 quả.', ra: 'Ra ném bóng', vao: 'Em ném bóng' },
    day: { hua: 'Đúng thì dây quay chậm hơn.', dung: 'Đúng. Dây quay chậm, được vướng dây 1 lần.', sai: 'Chưa đúng, dây quay nhanh hơn và không được vướng.', ra: 'Vào nhảy', vao: 'Chuẩn bị nhảy' },
    sut: { hua: 'Đúng thì tâm ngắm vững hơn.', dung: 'Đúng. Tâm ngắm vững, em biết trước hướng bóng của bạn.', sai: 'Chưa đúng, tâm ngắm sẽ rung.', ra: 'Vào sút', vao: 'Em sút' },
    chay: { hua: 'Đúng thì em xuất phát nhanh.', dung: 'Đúng. Em xuất phát nhanh.', sai: 'Chưa đúng, em xuất phát chậm hơn.', ra: 'Vào chạy', vao: 'Chạy' },
  };
  let d = null, G = null;

  // ── Khung ──
  const $ = (t) => d.querySelector(`[data-${t}]`);
  const khungHtml = () => `<div class="cl-canh" data-canh></div>
      <div class="cl-tren"><div class="cl-bang" data-bang hidden></div>
        <div class="cl-goc"><button type="button" class="cl-nho" data-lam="dung" hidden>Tạm dừng</button><button type="button" class="cl-nho" data-lam="thoat">Về sân trường</button></div></div>
      <p class="cl-goi" data-goi role="status" aria-live="polite" hidden></p><p class="cl-dat" data-dat role="status" hidden></p><div class="cl-noi" data-noi aria-hidden="true"></div>
      <div class="tt-luc" data-luc hidden aria-hidden="true"><i data-vung></i><b data-kim></b></div>
      <div class="cl-phim tt-nut" data-phim hidden><button type="button" data-an><kbd>Cách</kbd><b data-ten></b><small data-phu></small></button></div>
      <p class="cl-meo" data-meo hidden></p><section class="cl-hop" data-hop hidden></section><p class="cl-tai" data-tai>Đang dựng sân</p>`;
  function mo(o) {
    if (G) dongNgay();
    if (!d) {
      d = document.createElement('dialog'); d.id = 'arTT'; d.className = 'cl tt'; d.setAttribute('aria-label', 'Sân thể thao'); document.body.appendChild(d);
      d.addEventListener('cancel', (e) => { e.preventDefault(); if (!G) return; if (G.pha === 'chon' || G.pha === 'het') dong(); else if (G.pha === 'nghi') tiep(); else tamDung(); });
      d.addEventListener('click', bam); d.addEventListener('pointerdown', chamXuong); d.addEventListener('pointermove', chamKeo); ['pointerup', 'pointercancel'].forEach((t) => d.addEventListener(t, chamNhac)); d.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-an]')) e.preventDefault(); });
    }
    d.innerHTML = khungHtml(); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); document.documentElement.classList.add('tq-mo');
    const mon = o && K.MON[o.mon] ? o.mon : 'ro', tt = A.profile().tt || {};
    G = { xong: (o && o.xong) || null, pha: 'chon', chon: { mon, muc: K.MUC[(tt[mon] || {}).muc] ? tt[mon].muc : 'de' }, V: null, P: null, T: null, phim: new Set(), tay: null, an: null, nhan: false, trai: false, phai: false, hen: [], raf: 0, t0: 0 };
    datCho(); dungSan(); veChon(); chay(); const v = d.querySelector('[data-lam="vao"]'); if (v && !v.disabled) v.focus({ preventScroll: true });
    return true;
  }
  function dongNgay() { if (!G) return null; cancelAnimationFrame(G.raf); if (G.V) G.V.bo(); const x = G; G = null; if (d.open) { if (d.close) d.close(); else d.removeAttribute('open'); } d.innerHTML = ''; document.documentElement.classList.remove('tq-mo'); return x; }
  function dong() { const x = dongNgay(); if (x && x.xong) x.xong(); }

  let luot = 0;
  /** Dựng sân của môn đang chọn: 3D nếu máy vẽ được, không thì tranh. */
  function dungSan(tranh) {
    const me = G, so = ++luot, SAN = global.EduArenaSan, ba = !tranh && !G.tranh && SAN && SAN.co3D && SAN.co3D(); if (G.V) { G.V.bo(); G.V = null; }
    $('tai').hidden = false; $('tai').textContent = 'Đang dựng sân ' + K.MON[G.chon.mon].ten.toLowerCase();
    const o = { khung: $('canh'), mon: G.chon.mon, canh: SAN && SAN.canhNay ? SAN.canhNay() : null, em: BC.lookOf(A.profile(), A.nickName()), ban: BC.norm(BAN[G.chon.muc]), yen: reduced(), cham: (ly) => { if (G !== me || so !== luot) return; me.tranh = true; if (ly) dungSan(true); } };
    const nap = ba ? SAN.tai3D(['nen', 'nguoi', 'cay', 'canh', 'the-thao']).then((S3) => S3.theThao(o)) : global.EduLazyLoad.loadScripts(['js/arena/arena-tt-tranh.js']).then(() => global.EduArenaTTTranh(o));
    nap.then((V) => { if (!V) return; if (G !== me || so !== luot) { V.bo(); return; } G.V = V; V.goc(gocNay()); V.co(); $('tai').hidden = true; d.classList.toggle('is-tranh', !V.ba); G.veLai = true; G.dungHinh = 0; })
      .catch((e) => { console.warn('[Thể thao]', e && e.message); if (G !== me || so !== luot) return; if (ba) { me.tranh = true; dungSan(true); } else $('tai').textContent = 'Máy chưa dựng được sân. Em tải lại trang rồi thử lại.'; });
  }
  const gocNay = () => ({ chon: 'cho', het: 'cho', hoi: 'hoi', nghi: G.truoc === 'hoi' ? 'hoi' : 'choi' }[G.pha] || 'choi');
  function datPha(p) {
    G.pha = p; d.dataset.pha = p; d.dataset.mon = G.chon.mon; if (G.V) G.V.goc(gocNay()); const choi = p === 'choi' || p === 'xong';
    $('phim').hidden = !choi; $('bang').hidden = p === 'chon' || p === 'het'; d.querySelector('[data-lam="dung"]').hidden = !choi && p !== 'hoi'; d.querySelector('[data-lam="thoat"]').hidden = p !== 'chon' && p !== 'het'; G.veLai = true; G.dungHinh = 0;
    if (!choi) { G.phim.clear(); G.tay = G.an = null; G.nhan = false; $('luc').hidden = true; }
  }
  const hop = (html, cls) => { const h = $('hop'); h.className = 'cl-hop ' + (cls || ''); h.innerHTML = html; h.hidden = !html; h.scrollTop = 0; return h; };
  const henGio = (f, ms) => { G.hen.push({ f, t: ms / 1000 }); };
  function datCho() { G.P = K.cho(G.T && !K.het(G.T) ? G.T : K.tranMoi(G.chon)); }

  // ── Màn chọn ──
  const kyCua = (m, x) => (!x || !x.tran ? '' : m === 'chay' ? `Về nhất ${x.thang} lần` : m === 'day' ? `Kỷ lục ${x.ky} cái` : m === 'ro' ? `Kỷ lục ${x.ky} điểm` : `Kỷ lục ${x.ky} bàn`);
  const mocCua = (mon, muc) => (mon === 'day' ? `Mốc ${K.tranMoi({ mon, muc }).ban} cái` : K.MUC[muc].chu);
  function veChon() {
    datPha('chon'); $('goi').hidden = $('meo').hidden = true; $('noi').innerHTML = '';
    const x = G.chon, M = K.MON[x.mon], tt = A.profile().tt || {}, src = A.deckSource(), n = src.questions ? boCau().length : 0;
    const o = (nhom, id, ten, chu) => `<button type="button" role="radio" aria-checked="${x[nhom] === id}" data-chon="${nhom}.${id}"><b>${esc(ten)}</b><small>${esc(chu)}</small></button>`;
    const lu = global.EduArenaHoc.luotNay(A), t = K.thuThach(A.today()), xongThu = (A.profile().ttNgay || {}).ngay === t.ngay;
    hop(`<h2>${esc(M.ten)}</h2><p class="cl-luat">Mỗi lượt bắt đầu bằng một câu hỏi. ${esc(M.chu)}</p>
      <p class="tt-thu${xongThu ? ' is-xong' : ''}">${xongThu ? 'Em đã xong thử thách hôm nay. Mai có thử thách mới.' : `<span>Thử thách hôm nay: <b>${esc(K.MON[t.mon].ten)}</b>, ${esc(t.chu)}. Thêm ${t.xu} xu.</span>${x.mon !== t.mon ? `<button type="button" data-chon="mon.${t.mon}">Chọn môn này</button>` : ''}`}</p>
      <h3 id="ttH1">Môn</h3><div class="cl-o cl-o4" role="radiogroup" aria-labelledby="ttH1">${Object.keys(K.MON).map((m) => o('mon', m, K.MON[m].ten, kyCua(m, tt[m]) || (K.MON[m].noi === 'san' ? 'Trong sân trường' : 'Ngoài cổng trường'))).join('')}</div>
      <h3 id="ttH2">${x.mon === 'day' ? 'Mốc cần nhảy qua' : 'Đấu với'}</h3><div class="cl-o" role="radiogroup" aria-labelledby="ttH2">${Object.keys(K.MUC).map((m) => o('muc', m, x.mon === 'day' ? { de: 'Mới tập', vua: 'Quen tay', kho: 'Đội tuyển' }[m] : K.MUC[m].ten, mocCua(x.mon, m))).join('')}</div>
      <p class="cl-luat tt-cach">${chamTay() ? esc(M.cham) : esc(M.phim)}</p>
      <div class="cl-cuoi"><p class="cl-bo">${!src.questions ? 'Đang tải câu hỏi.' : n < 3 ? 'Bộ câu này có ít câu chọn đáp án. Em vào Phòng Tin học đổi bộ khác rồi quay lại.' : `Câu hỏi: <b>${esc(src.title || 'bộ đang chọn')}</b>. Trận này có ${M.soCau} câu.${global.EduArenaHoc.chuLuot(lu)}`}</p><button type="button" class="cl-chinh" data-lam="vao" ${n < 3 || (lu && !lu.con) ? 'disabled' : ''}>Vào sân</button></div>`, 'is-chon');
    if (!src.questions) setTimeout(() => { if (G && G.pha === 'chon') veChon(); }, 900);
  }
  let nhoBo = null;
  function boCau() { const q = A.deckSource().questions; if (!q) return []; if (!nhoBo || nhoBo.q !== q) nhoBo = { q, n: C.buildDeck(q, A.rng, 0, ['choice']) }; return nhoBo.n; }
  function chon(k, v) {
    A.sfx('click'); const cu = G.chon[k]; G.chon[k] = v; if (k === 'mon') { const m = (A.profile().tt || {})[v]; if (m && K.MUC[m.muc]) G.chon.muc = m.muc; } G.T = null; datCho(); veChon(); const el = d.querySelector(`[data-chon="${k}.${v}"]`); if (el) el.focus();
    if (cu !== v) dungSan();
  }

  // ── Trận ──
  function vaoTran() { const bo = C.buildDeck(A.deckSource().questions, A.rng, 0, ['choice']); if (bo.length < 3) return; const H = global.EduArenaHoc, lu = H.luotNay(A), p = A.profile(); if (lu && !lu.con) { G.T = null; veChon(); return; } /* hết lượt ra sân: về bảng chọn, ghi cách có thêm lượt */
    G.bo = bo; G.T = K.tranMoi(G.chon); G.T.thu = K.thuTran(G.T, ((p.tt || {})[G.T.mon] || {}).thu || 0); if (lu) H.ghiTran(p, A.today()); H.onTruoc(G.T, p, bo); A.save(); G.luc = Date.now(); hop(''); A.sfx('go'); hoi(); }
  function veBang() {
    const T = G.T, mon = T.mon, c = Math.min(T.cau + (G.pha === 'hoi' && !G.daTra ? 1 : 0), T.toiDa), ban = K.MUC[T.muc].ten, o = (ai, ten, so) => `<div class="cl-doi is-${ai}"><span>${esc(ten)}</span><b>${so}</b></div>`;
    const giua = `<p>${mon === 'chay' ? 'Chặng' : 'Lượt'} ${Math.max(1, c)}/${T.toiDa}${mon === 'ro' && G.pha === 'choi' && G.P.phase === 'em' ? `<br><small>Còn ${G.P.con} quả</small>` : mon === 'day' && G.pha === 'choi' ? `<br><small>${G.P.mang ? 'Còn 1 lần vướng' : 'Hết lần vướng'}</small>` : ''}</p>`;
    if (mon === 'chay') { const D = K.CHAY.dai * K.CHAY.chang, p = (v) => (kep(v / D, 0, 1) * 100).toFixed(1); $('bang').innerHTML = `<div class="cl-doi is-em"><span>Em đang thứ</span><b>${K.hang(T)}</b></div><div class="tt-duong"><i class="is-ban" style="left:${p(T.d1)}%"></i><i class="is-ban" style="left:${p(T.d2)}%"></i><i class="is-em" style="left:${p(T.em)}%"></i></div>${giua}`; return; }
    $('bang').innerHTML = mon === 'day' ? `${o('em', 'Em', T.em)}${giua}${o('ban', 'Mốc', T.ban)}` : `${o('em', 'Em', T.em)}${giua}${o('ban', ban, T.ban)}`;
  }
  /** Chữ tiến độ của một thử thách khi chưa đạt. */
  function tienChu(T, x, het) {
    const t = K.tienDoTran(T, x, het);
    if (x.id === 'tl') return { ten: x.ten, dat: t.dat, tien: het ? (T.log.length < 4 ? 'Chưa đủ 4 câu' : `Được ${t.co}%`) : `Đang ${t.co}%` };
    const tien = x.id === 'moc' ? `${t.co}/${T.ban} cái` : x.id === 'nhat' ? (T.cau ? `Đang thứ ${t.co}` : 'Chưa chạy') : x.id === 'vap' ? (t.co ? `Đã vấp ${t.co} lần` : het ? '' : 'Chưa vấp') : `${t.co}/${x.can}`;
    return { ten: x.ten, dat: t.dat, tien };
  }
  const ttHtml = (T, het, tieuDe) => global.EduArenaHoc.thuHtml(T.thu.map((x) => tienChu(T, x, het)), het, tieuDe);
  /** Thử thách vừa đạt giữa trận: báo một lần. */
  function kiemTT() { const T = G.T; if (!T || !T.thu) return; const x = T.thu.find((v) => !v.bao && !v.het && K.tienDoTran(T, v, false).dat); if (!x) return; x.bao = true; global.EduArenaHoc.baoThu($('dat'), x.ten); G.datT = 2.8; A.sfx('sparkle'); }
  function hoi() {
    const T = G.T; G.daTra = false; datCho(); datPha('hoi'); $('goi').hidden = $('meo').hidden = true; veBang(); const H = global.EduArenaHoc, c = H.chonCau(T, G.bo), q = G.q = c.q, n = H.chuoi(T);
    const h = hop(`<p class="cl-so">Câu ${T.cau + 1}. ${c.on ? 'Ôn lại câu em sai ở trận trước. ' : c.lai ? 'Hỏi lại câu em trả lời sai lúc nãy. ' : ''}${LOI[T.mon].hua}${n >= 2 ? ` <b class="cl-chuoi">Đúng liền ${n} câu</b>` : ''}</p><p class="cl-cau">${esc(q.text).replace(/\s+—\s+(?=[^—]*$)/, '\n')}</p>${q.img ? `<img class="cl-anh" src="${esc(q.img)}" alt="">` : ''}
      ${T.cau === 0 && T.thu ? ttHtml(T, false) : ''}<div class="cl-da">${q.options.map((x, i) => `<button type="button" data-da="${i}"><i>${CHU[i]}</i><span>${esc(x)}</span></button>`).join('')}</div><div class="cl-kq" data-kq role="status" aria-live="assertive"></div>`, 'is-hoi');
    h.tabIndex = -1; h.focus({ preventScroll: true }); G.doc = H.moCau(h, q);
  }
  function traLoi(i) {
    if (G.pha !== 'hoi' || G.daTra || (G.doc && !G.doc.xong())) return; const q = G.q, T = G.T, dung = i === q.correctIdx, L = LOI[T.mon]; G.daTra = true; G.dungCau = dung; T.log.push({ q, ok: dung, chosen: i }); if (T.thu) { /* T.dung chỉ tăng lúc vào lượt (K.luot): cộng tạm để ô tỉ lệ đúng khớp */ if (dung) T.dung++; global.EduArenaHoc.moiThu($('hop'), ttHtml(T, false, false)); if (dung) T.dung--; } A.sfx(dung ? 'correct' : 'wrong');
    d.querySelectorAll('[data-da]').forEach((b, k) => { b.disabled = true; if (k === q.correctIdx) b.className = 'is-dung'; else if (k === i) b.className = 'is-sai'; }); const kq = d.querySelector('[data-kq]');
    if (dung) { kq.innerHTML = `<b>${esc(L.dung)}</b>`; kiemTT(); henGio(vaoLuot, 1200); return; }
    const lai = global.EduArenaHoc.ghiSai(T, q); kq.innerHTML = `<b>${esc(L.sai)}</b> Đáp án là <em>${esc(q.options[q.correctIdx])}</em>.${q.expl ? ` ${esc(q.expl)}` : ''}${lai ? ' Câu này sẽ được hỏi lại.' : ''}<button type="button" class="cl-chinh" data-lam="tiepcau">${esc(L.ra)}</button>`; const b = kq.querySelector('button'); b.scrollIntoView({ block: 'nearest' }); global.EduArenaHoc.choDoc(b);
  }
  function vaoLuot() {
    const T = G.T, M = K.MON[T.mon]; hop(''); G.P = K.luot(T, G.dungCau, A.rng); G.truocLuot = [T.em, T.ban]; G.dem = 0; if (G.V && G.V.tat) G.V.tat(); datPha('choi'); nut(M.nut, M.nutPhu); veBang(); goi(LOI[T.mon].vao, '', 1100);
    const m = $('meo'), x = (A.profile().tt || {})[T.mon]; m.hidden = !!(x && x.tran > 1) || T.cau > 2; m.textContent = chamTay() ? M.cham : M.phim; if (document.activeElement && document.activeElement !== d) document.activeElement.blur();
  }
  const nut = (ten, phu) => { if ($('ten').textContent !== ten) { $('ten').textContent = ten; $('phu').textContent = phu; } };
  function goi(to, nho, ms) { const g = $('goi'); g.innerHTML = `<b>${esc(to)}</b>${nho ? `<span>${esc(nho)}</span>` : ''}`; g.hidden = false; g.classList.remove('is-moi'); void g.offsetWidth; g.classList.add('is-moi'); G.goiT = (ms || 1300) / 1000; }
  function noi(chu, x, y, z, loai) { if (!G.V) return; const q = G.V.chieu(x, y, z), e = document.createElement('b'); e.textContent = chu; e.className = 'is-' + (loai || 'tot'); e.style.cssText = `left:${kep(q.x, 60, G.V.w - 60).toFixed(0)}px;top:${kep(q.y, 90, G.V.h - 60).toFixed(0)}px`; $('noi').appendChild(e); setTimeout(() => e.remove(), 900); }

  // ── Việc vừa xảy ra trên sân: tiếng, chữ, điệu bộ ──
  function viec(e) {
    viec1(e); if (G && G.T && /^(vao|du|bat|qua)$/.test(e.k)) kiemTT();
  }
  function viec1(e) {
    const T = G.T, P = G.P, V = G.V, mon = T.mon, ban = K.MUC[T.muc].ten, R = K.RO.rim, S = K.SUT.z;
    if (e.k === 'nem') { A.sfx('flip'); return; } if (e.k === 'vanh' || e.k === 'bang') { A.sfx('click'); return; }
    if (e.k === 'nhay') { A.sfx('flip'); return; } if (e.k === 'lan') { A.sfx('click'); return; }
    if (e.k === 'sut') { A.sfx('boom'); V.no(0, .2, e.ai === 'em' ? 0 : .1, .9); return; }
    if (mon === 'ro') {
      if (e.k === 'vao') { A.sfx(e.ai === 'em' ? 'cheer' : 'match'); V.no(R[0], R[1] - .1, R[2], 1.3); if (e.ai === 'em' && e.sach) goi('Sạch lưới', `+${e.diem} điểm`, 1000); else noi(`${e.ai === 'em' ? '' : ban + ' '}+${e.diem}`, R[0], R[1] + .5, R[2], e.ai === 'em' ? 'dep' : 'ban'); if (e.ai === 'em') V.dien('em', 'mung', 900); veBang(); }
      else if (e.k === 'truot' && e.ai === 'em') { noi('Trượt', R[0], R[1] + .5, R[2], 'yeu'); veBang(); }
    } else if (mon === 'day') {
      if (e.k === 'qua') { A.sfx(e.dem % 5 ? 'click' : 'combo'); noi(String(e.dem), 0, 1.75, 0, e.dep ? 'dep' : 'tot'); veBang(); }
      else if (e.k === 'vap') { A.sfx('whoosh'); noi('Vướng dây', 0, 1.7, 0, 'yeu'); V.dien('em', 'trung', 800); veBang(); } else if (e.k === 'du') { goi('Đủ 20 cái', '', 1200); A.sfx('cheer'); V.dien('em', 'mung', 1200); }
    } else if (mon === 'sut') {
      if (e.k === 'thu') { goi(`${ban} sút, em giữ khung thành`, P.biet ? 'Vòng vàng báo chỗ bóng sẽ tới' : 'Nhìn bóng rồi bay người', 1500); nut('Bay người', 'giữ hướng rồi bấm'); return; }
      const em = e.ai === 'em', b = P.bong; veBang();
      if (e.k === 'vao') { A.sfx(em ? 'cheer' : 'whoosh'); V.no(b.x, b.y, S - .3, 1.6); goi(em ? 'Vào' : `${ban} sút vào`, '', 1200); if (em) { V.dien('em', 'mung', 1300); V.dien('ban', 'so', 1100); V.voTay(); } else { V.dien('ban', 'mung', 1200); } }
      else if (e.k === 'bat') { A.sfx(em ? 'match' : 'cheer'); V.no(b.x, b.y, b.z, 1.4); V.rung(.12); goi(em ? `${ban} đỡ được` : 'Em đỡ được', '', 1200); if (!em) V.voTay(); }
      else { A.sfx('match'); goi(e.k === 'cot' ? 'Trúng khung gỗ' : 'Bóng ra ngoài', '', 1200); }
    } else {
      if (e.k === 'quaRao') { A.sfx('combo'); noi('Qua rào', P.em.x, 1.7, P.em.z, 'dep'); } else if (e.k === 'vap') { A.sfx('boom'); V.rung(.22); noi('Vấp rồi', P.em.x, 1.7, P.em.z, 'yeu'); V.dien('em', 'trung', 550); }
    }
  }
  function xongLuot() {
    const T = G.T, [a, b] = G.truocLuot, ban = K.MUC[T.muc].ten, m = T.mon; datPha('xong'); $('luc').hidden = true; $('meo').hidden = true; veBang();
    if (m === 'ro') goi(`Em ghi ${T.em - a} điểm`, `${ban} ghi ${T.ban - b} điểm`, 1700); else if (m === 'day') goi(`Lượt này ${T.em - a} cái`, `Tổng ${T.em}, mốc ${T.ban}`, 1700); else if (m === 'chay') { const h = K.hang(T); goi(K.het(T) ? `Em về thứ ${h}` : `Xong chặng ${T.cau}`, K.het(T) ? '' : `Em đang thứ ${h}`, 1700); A.sfx(h === 1 ? 'cheer' : 'match'); G.V.voTay(); if (h === 1) G.V.dien('em', 'mung', 1500); }
    henGio(() => (K.het(T) ? ketThuc() : hoi()), m === 'sut' ? 350 : 1700);
  }

  // ── Kết thúc ──
  function ketThuc() {
    const T = G.T, p = A.profile(), r = K.ghi(p, T, A.today()), thu = K.thuThach(A.today()), sai = T.log.filter((x) => !x.ok), ban = K.MUC[T.muc].ten, M = K.MON[T.mon], m = T.mon; A.addDaily(T.dung); global.EduArenaHoc.ghiDungChoi(p, A.today(), T.dung); global.EduArenaHoc.nhoSai(p, T.log); const lu = global.EduArenaHoc.luotNay(A); let so = null;
    try { so = A.toBook(A.nickName(), T.log, M.ten); } catch (e) { /* chưa có sổ tay thì thôi */ }
    try { const n = T.log.length, tl = n ? Math.round(T.dung / n * 100) : 0; global.EduGamification && global.EduGamification.recordGameSession('arena-' + m, { score: tl, scoreType: 'percent', accuracy: tl, correctAnswers: T.dung, wrongAnswers: n - T.dung, durationSec: Math.round((Date.now() - G.luc) / 1000), showReward: false }); } catch (e) { /* phần thêm */ }
    A.save(); A.refreshWallet(); datCho(); datPha('het'); $('goi').hidden = $('meo').hidden = true; $('noi').innerHTML = ''; A.sfx(r.kq === 'thang' ? 'win' : 'match'); if (G.V) { if (G.V.tat) G.V.tat(); G.V.dien(r.kq === 'thua' ? 'ban' : 'em', 'mung', 4000); }
    const s = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`, dau = m === 'day' ? (r.kq === 'thang' ? 'Em nhảy qua mốc' : `Còn thiếu ${T.ban - T.em} cái`) : m === 'chay' ? `Em về thứ ${r.hang}` : r.kq === 'thang' ? `Em thắng ${ban}` : r.kq === 'thua' ? `${ban} thắng trận này` : 'Hai bạn hoà nhau';
    const phu = { ro: [T.dep, 'quả sạch lưới'], day: [T.dep, 'cái đúng nhịp'], sut: [T.dep, 'cú sút góc cao, lần đỡ bóng'], chay: [T.vap, 'lần vấp'] }[m], ky = m === 'chay' ? [p.tt.chay.thang, 'lần về nhất'] : [p.tt[m].ky, r.kyMoi ? 'kỷ lục mới' : 'kỷ lục của em'];
    hop(`<h2>${esc(dau)}</h2><p class="cl-ti">${m === 'day' ? `${T.em} <small>cái</small>` : m === 'chay' ? `${T.dep} <small>rào đã qua</small>` : `${T.em} <i>:</i> ${T.ban}`}</p>
      <div class="cl-tk">${s(`${T.dung}/${T.log.length}`, 'câu đúng')}${s(...phu)}${s(...ky)}${s('+' + r.xu, `xu, đang có ${p.coins}`)}</div>
      ${T.thu ? ttHtml(T, true, `Thử thách trận: đạt ${r.tt.filter((x) => x.dat).length}/${r.tt.length}`) : ''}${r.thu ? `<p class="tt-thu is-xong">Em xong thử thách hôm nay: ${esc(thu.chu)}. Thêm ${r.thu} xu.</p>` : thu.mon === m && (p.ttNgay || {}).ngay !== thu.ngay ? `<p class="tt-thu"><span>Thử thách hôm nay: ${esc(thu.chu)}. Em chơi lại thử xem.</span></p>` : ''}
      ${r.kq === 'thang' && T.muc !== 'kho' ? '<p class="cl-luat">Lần tới em thử mức khó hơn xem sao.</p>' : r.kq === 'thua' && T.dung / T.log.length < .6 ? '<p class="cl-luat">Đúng nhiều câu hơn thì lượt chơi dễ hơn.</p>' : ''}
      ${lu && !lu.con ? `<p class="cl-luat">${global.EduArenaHoc.chuLuot(lu).trim()}</p>` : ''}<div class="cl-nut"><button type="button" class="cl-chinh" data-lam="lai" ${lu && !lu.con ? 'disabled' : ''}>Chơi tiếp</button><button type="button" class="cl-phu" data-lam="doi">Đổi môn, đổi mức</button></div>
      ${A.bookNoteHtml(so)}${sai.length ? `<details class="ar-review" open>${A.reviewHtml(sai)}</details>` : ''}`, 'is-het');
    d.querySelector(lu && !lu.con ? '[data-lam="doi"]' : '[data-lam="lai"]').focus({ preventScroll: true });
  }

  // ── Tạm dừng, vòng vẽ ──
  function tamDung() {
    if (!G || !['choi', 'xong', 'hoi'].includes(G.pha)) return; G.truoc = G.pha; G.giuHop = G.pha === 'hoi' ? [...$('hop').childNodes] : null; G.giuCls = $('hop').className; datPha('nghi'); $('hop').replaceChildren(); const M = K.MON[G.T.mon];
    hop(`<h2>Tạm dừng</h2><p class="cl-luat">${esc(M.chu)}</p><p class="cl-luat">${esc(chamTay() ? M.cham : M.phim)}</p>${G.T.thu ? ttHtml(G.T, false) : ''}<div class="cl-nut"><button type="button" class="cl-chinh" data-lam="tiep">Chơi tiếp</button><button type="button" class="cl-phu" data-lam="bo">Bỏ trận</button></div>`, 'is-nghi'); d.querySelector('[data-lam="tiep"]').focus();
  }
  function tiep() { if (!G || G.pha !== 'nghi') return; const t = G.truoc; if (G.giuHop) { const h = $('hop'); h.className = G.giuCls; h.replaceChildren(...G.giuHop); } else hop(''); datPha(t); veBang(); if (t !== 'hoi' && document.activeElement) document.activeElement.blur(); G.t0 = performance.now(); }
  /** Nút bấm của nhịp này. Làm thủ môn thì nhìn ngược lại: phải màn hình là -x trên sân. */
  function nhip() {
    const f = G.phim; let x = 0, y = 0; if (f.has('ArrowLeft')) x--; if (f.has('ArrowRight')) x++; if (f.has('ArrowUp')) y++; if (f.has('ArrowDown')) y--; if (G.tay) { x = kep(G.tay.dx / 46, -1, 1); y = kep(-G.tay.dy / 46, -1, 1); }
    if (G.T.mon === 'sut' && /thu|2$/.test(G.P.phase)) x = -x; const N = { x, y, giu: f.has(' ') || !!G.an, nhan: G.nhan, trai: G.trai, phai: G.phai }; if (G.nhan && !N.giu && G.T.mon !== 'day' && G.T.mon !== 'chay') N.giu = true; G.nhan = G.trai = G.phai = false; return N;
  }
  function buoc(dt) { const N = nhip(); K.buoc(G.T, G.P, dt, N, A.rng); const ev = G.P.ev.splice(0); for (const e of ev) viec(e); if (G.P.xong && G.pha === 'choi') xongLuot(); }
  function veLuc() {
    const P = G.P, co = G.pha === 'choi' && P.nap, l = $('luc'); if (l.hidden === co) l.hidden = !co; if (!co) return; const v = G.T.mon === 'ro' ? [K.RO.dep - P.vung, K.RO.dep + P.vung] : K.SUT.vung, g = $('vung'); g.style.left = v[0] * 100 + '%'; g.style.width = (v[1] - v[0]) * 100 + '%'; $('kim').style.left = (P.luc * 100).toFixed(1) + '%';
  }
  function chay() {
    const me = G; G.t0 = performance.now();
    const k = (t) => {
      if (G !== me) return; G.raf = requestAnimationFrame(k); const thuc = Math.min(.25, Math.max(0, (t - G.t0) / 1000)); G.t0 = t; if (!G.V || document.hidden || (G.pha === 'nghi' && !G.veLai)) return; const dt = Math.min(.05, thuc);
      if (G.pha !== 'nghi') { G.hen.forEach((h) => { h.t -= dt; }); const x = G.hen.filter((h) => h.t <= 0); G.hen = G.hen.filter((h) => h.t > 0); x.forEach((h) => { if (G === me) h.f(); }); if (G !== me) return; if (G.goiT > 0) { G.goiT -= dt; if (G.goiT <= 0) $('goi').hidden = true; } if (G.datT > 0) { G.datT -= dt; if (G.datT <= 0) $('dat').hidden = true; } }
      if (G.pha === 'choi') { let c = dt; while (c > 1e-6 && G.pha === 'choi') { const b = Math.min(c, 1 / 60); buoc(b); c -= b; if (G !== me) return; } veLuc(); if (G.T.mon === 'chay' && (G.dem = (G.dem || 0) + 1) % 12 === 0) veBang(); }
      const dong2 = G.pha === 'choi' || G.pha === 'xong' || G.pha === 'het' || (G.pha === 'chon' && !reduced());
      if (!dong2) { G.dungHinh += dt; if (G.dungHinh > 1.6 && !G.veLai) return; } if (G.pha === 'nghi') G.dungHinh = 9; // đang đọc câu hỏi thì nền đứng yên
      G.P.thuc = thuc; G.V.khung(G.pha === 'nghi' ? 0 : dt, G.P); if (G !== me) return; if (G.pha === 'nghi' || G.dungHinh > .1) G.veLai = false;
    };
    G.raf = requestAnimationFrame(k);
  }

  // ── Điều khiển ──
  function bam(e) {
    if (!G) return; const c = e.target.closest('[data-chon]'), a = e.target.closest('[data-da]'), l = e.target.closest('[data-lam]'); if (c) { const [k, v] = c.dataset.chon.split('.'); chon(k, v); return; } if (a) { traLoi(+a.dataset.da); return; } if (!l) return;
    A.sfx('click'); const x = l.dataset.lam; if (x === 'vao' || x === 'lai') vaoTran(); else if (x === 'thoat') dong(); else if (x === 'dung') tamDung(); else if (x === 'tiep') tiep(); else if (x === 'bo' || x === 'doi') { G.hen = []; G.T = null; G.daTra = false; datCho(); if (G.V && G.V.tat) G.V.tat(); veChon(); } else if (x === 'tiepcau') { l.disabled = true; vaoLuot(); }
  }
  function chamXuong(e) {
    if (!G) return; if (e.target.closest('[data-an]')) { e.preventDefault(); if (G.pha === 'choi') { G.an = { id: e.pointerId }; G.nhan = true; } return; }
    if (G.pha === 'choi' && !G.tay && e.pointerType !== 'mouse' && !e.target.closest('button') && (e.clientX < d.clientWidth * .62 || G.T.mon === 'chay')) G.tay = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  }
  function chamKeo(e) { const t = G && G.tay; if (!t || t.id !== e.pointerId) return; t.dx = e.clientX - t.x; t.dy = e.clientY - t.y; if (G.T.mon === 'chay' && Math.abs(t.dx) > 34) { G[t.dx > 0 ? 'phai' : 'trai'] = true; t.x = e.clientX; t.y = e.clientY; t.dx = t.dy = 0; } }
  function chamNhac(e) { if (!G) return; if (G.tay && G.tay.id === e.pointerId) G.tay = null; if (G.an && G.an.id === e.pointerId) G.an = null; }
  document.addEventListener('keydown', (e) => {
    if (!G || e.ctrlKey || e.metaKey || e.altKey) return; const choi = G.pha === 'choi' || G.pha === 'xong';
    if (choi && (/^Arrow/.test(e.key) || e.code === 'Space')) {
      e.preventDefault(); e.stopPropagation(); if (e.repeat) return; const cach = e.code === 'Space', chay2 = G.T.mon === 'chay'; G.phim.add(cach ? ' ' : e.key);
      if (cach || (e.key === 'ArrowUp' && (chay2 || G.T.mon === 'day'))) G.nhan = true; if (chay2 && e.key === 'ArrowLeft') G.trai = true; if (chay2 && e.key === 'ArrowRight') G.phai = true; return;
    }
    if (e.code === 'KeyP' && !e.repeat) { if (G.pha === 'nghi') tiep(); else tamDung(); return; }
    if (G.pha === 'hoi' && !G.daTra) { const n = /^[1-6]$/.test(e.key) ? +e.key - 1 : /^Key[A-F]$/.test(e.code) ? e.code.charCodeAt(3) - 65 : -1; if (n >= 0 && n < G.q.options.length) { e.preventDefault(); traLoi(n); } }
  }, true);
  document.addEventListener('keyup', (e) => { if (G) G.phim.delete(e.code === 'Space' ? ' ' : e.key); }, true);
  global.addEventListener('blur', () => { if (G) { G.phim.clear(); G.tay = G.an = null; if (G.pha === 'choi') tamDung(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && G.pha === 'choi') tamDung(); });
  global.addEventListener('resize', () => { if (G && G.V) { G.V.co(); G.veLai = true; G.dungHinh = 0; } });
  // Link mở thẳng: arena.html?vao=ro | day | sut | chay
  const vao = new URLSearchParams(global.location.search).get('vao'); if (K.MON[vao]) global.addEventListener('load', () => global.EduArenaSan.moTT(vao), { once: true });
  global.EduArenaTT = { mo, dong, state: () => G };
})(window);
