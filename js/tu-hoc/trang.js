/* ============================================================
   js/tu-hoc/trang.js — khung chung của trang Tự học (tu-hoc.html môn Tin, tu-hoc-toan.html môn Toán):
   chọn lớp → chọn bài → học một bài qua 5 bước. Môn học nằm ở window.TuHocMon (mon-tin.js, mon-toan.js).
   Địa chỉ: #chon-lop · #lop-3 · #lop-3-bai-5 · #lop-3-on · #phu-huynh (nút Quay lại của trình duyệt dùng được).
   0 lượt Firestore, 0 lần gọi Apps Script. Tiến độ: localStorage[TuHocMon.kho] = { "lop-3-bai-5": số lần học xong };
   lịch ôn lại (on-lai.js): localStorage[TuHocMon.kho + "_on"].
   ============================================================ */
(function () {
  'use strict';
  const M = window.TuHocMon, S = window.TuHocSoan, O = window.TuHocOnLai, HINH = M.hinh, KHO = M.kho, KHO_ON = KHO + '_on', chu = M.chu;
  const $ = (id) => document.getElementById(id), than = $('thThan');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BUOC = ['Đoán', 'Thử', 'Ghi nhớ', 'Tìm lỗi', 'Luyện'];

  // ── Tiến độ trên máy ──
  const doc = (k = KHO) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const ghi = (d, k = KHO) => { try { localStorage.setItem(k, JSON.stringify(d)); } catch (e) { /* máy chặn lưu: vẫn học được */ } };
  const ma = (l, b) => `lop-${l}-bai-${b}`;
  const homNay = () => O.ngay(new Date());
  const henOn = (m, nho) => ghi(O.ghiKetQua(doc(KHO_ON), m, nho, homNay()), KHO_ON);

  // ── Đọc thành tiếng: chỉ hiện nút khi máy có giọng tiếng Việt ──
  const giong = () => (window.speechSynthesis ? speechSynthesis.getVoices().find((v) => /^vi/i.test(v.lang)) : null);
  const im = () => { if (window.speechSynthesis) speechSynthesis.cancel(); };
  function docTo(chu) { const v = giong(); if (!v) return; im(); const u = new SpeechSynthesisUtterance(chu); u.voice = v; u.lang = v.lang; u.rate = 0.9; speechSynthesis.speak(u); }
  if (window.speechSynthesis) { const co = () => document.documentElement.classList.toggle('co-giong', !!giong()); co(); speechSynthesis.addEventListener?.('voiceschanged', co); }
  const nghe = (loi) => `<button type="button" class="th-nghe" data-nghe="${esc(M.doc(loi))}">Nghe</button>`;
  than.addEventListener('click', (e) => { const b = e.target.closest('[data-nghe]'); if (b) docTo(b.dataset.nghe); });

  // ── Khung trang ──
  let luot = 0; // mỗi lần đổi trang tăng 1: dữ liệu tải về muộn của trang cũ thì bỏ
  function khung(ten, ve, chuVe, html, lop) {
    im(); document.title = `${ten} — ${M.trang}`; $('thTen').textContent = ten;
    const v = $('thVe'); v.href = ve; v.textContent = chuVe; v.className = 'th-nutdau' + (ve[0] === '#' ? ' ve' : '');
    $('thNha').hidden = ve[0] === '#';
    $('thPhu').hidden = ten === 'Bố mẹ và thầy cô';
    document.body.dataset.nhom = lop ? M.nhom(lop) : '';
    than.innerHTML = html;
  }
  const loiTai = (thuLai) => { than.innerHTML = '<div class="th-hep"><p class="th-hoi">Chưa tải được bài. Em kiểm tra mạng rồi thử lại nhé.</p><button type="button" class="th-chinh">Thử lại</button></div>'; than.querySelector('button').onclick = thuLai; };

  function chonLop() {
    const d = doc();
    khung(`${M.ten}: em học lớp mấy?`, ...M.khac, `<nav class="th-lop${M.cacLop.length > 6 ? ' chin' : ''}" aria-label="Chọn lớp">${M.cacLop.map((l) => {
      const x = Object.keys(d).filter((k) => k.startsWith(`lop-${l}-`)).length;
      return `<a href="#lop-${l}" data-nhom="${M.nhom(l)}"><span>${HINH[l]}</span><strong>Lớp <b>${l}</b></strong>${x ? `<em>Đã học ${x} trên ${M.soBai} bài</em>` : ''}</a>`;
    }).join('')}</nav>`);
  }

  async function motLop(l) {
    const toi = luot; khung(`${M.ten} lớp ${l}`, '#chon-lop', 'Chọn lớp', '<p class="th-cho">Đang mở lớp…</p>', l);
    let bai; try { bai = await M.cacBai(l); } catch (e) { return toi === luot && loiTai(() => motLop(l)); }
    if (toi !== luot) return;
    const d = doc(), tiep = bai.find((b) => !d[ma(l, b.so)]) || bai[0], xong = bai.filter((b) => d[ma(l, b.so)]).length;
    const on = O.canOn(d, doc(KHO_ON), l, homNay()), nOn = on.length * O.soCauMoiBai(on.length);
    let tu = 1;
    than.innerHTML = `<div class="th-mot"><a class="th-tiep" href="#${ma(l, tiep.so)}"><span>${HINH[l]}</span><b>${xong ? 'Học tiếp' : 'Bắt đầu'} bài ${tiep.so}</b><i>${esc(tiep.ten)}</i></a>
      <div>${on.length ? `<a class="th-on" href="#lop-${l}-on"><b>Ôn lại ${nOn} câu</b><span>Từ bài em đã học: ${on.slice().sort((x, y) => x - y).join(', ')}</span></a>` : ''}<p class="th-tom">${bai.length} bài, ${M.chuDe(l).length} chủ đề.${xong ? ` Em đã học ${xong} bài.` : ' Em học lần lượt hoặc chọn bài nào cũng được.'}</p>
      ${M.chuDe(l).map(([ten, den]) => { const ds = bai.filter((b) => b.so >= tu && b.so <= den); tu = den + 1; return `<section><h2>${esc(ten)}</h2><ul>${ds.map((b) => `<li><a href="#${ma(l, b.so)}"${d[ma(l, b.so)] ? ' class="xong"' : ''}><b>${b.so}</b><span>${esc(b.ten)}</span>${d[ma(l, b.so)] ? '<i>✓ Đã học</i>' : ''}</a></li>`).join('')}</ul></section>`; }).join('')}</div></div>`;
  }

  // ── Phần dùng chung của bài học và lượt ôn ──
  const dau = (viec, loi) => `<h2 id="thViec" tabindex="-1">${viec}</h2>${loi ? `<p class="th-y">${loi}</p>` : ''}`;
  const cauHtml = (c) => `<div class="th-hang giua"><p class="th-hoi">${chu(c.hoi)}</p>${nghe(c.hoi + '. ' + c.chon.join('. '))}</div>${c.hinh ? `<div class="th-minh">${c.hinh}</div>` : ''}`;
  const chonHtml = (c) => `<div class="th-chon">${c.chon.map((o, i) => `<button type="button" data-i="${i}">${chu(o)}</button>`).join('')}</div>`;
  const veDau = (the) => { the.querySelector('h2').focus({ preventScroll: true }); if (than.getBoundingClientRect().top < 0) than.scrollIntoView({ block: 'start' }); };

  /** Hỏi lần lượt từng câu có chấm, câu sai được hỏi lại ở cuối. → hàm cho nút Tiếp tục.
      ten(i, câu): tiêu đề. bao(câu, đúng): gọi khi em trả lời lần đầu. het(số câu đúng ngay): gọi khi hết câu. */
  function hoiLanLuot(the, toiNut, cau, { ten, bao, het }) {
    const hang = cau.map((c) => ({ c, lai: false })); let i = 0, dungNgay = 0;
    const ve = () => {
      const { c, lai } = hang[i]; let da = false; const chon = new Set(); toiNut.hidden = true;
      the.innerHTML = dau(lai ? 'Làm lại câu lúc nãy' : ten(i, c), c.nhieu ? 'Câu này có nhiều đáp án đúng. Chọn xong thì bấm Kiểm tra.' : '') + cauHtml(c) + chonHtml(c) + (c.nhieu ? '<button type="button" class="th-chinh th-kt" disabled>Kiểm tra</button>' : '') + '<p class="th-loi" role="status"></p>';
      const cham = () => {
        da = true; const ds = [...chon].map((k) => c.chon[k]), ok = S.dungHet(c, ds), p = the.querySelector('.th-loi');
        the.querySelectorAll('.th-chon button').forEach((x) => { const o = c.chon[x.dataset.i]; x.disabled = true; if (c.dung.includes(o)) x.classList.add('dung'); else if (chon.has(x.dataset.i)) x.classList.add('xem'); });
        the.querySelector('.th-kt')?.remove();
        p.className = 'th-loi ' + (ok ? 'dung' : 'xem'); p.innerHTML = (ok ? '✓ Đúng rồi. ' : 'Chưa đúng. Đáp án có dấu ✓. ') + chu(c.vi);
        if (!lai) { if (ok) dungNgay++; else hang.push({ c: { ...c, chon: S.xao(c.chon, Math.random) }, lai: true }); bao?.(c, ok); }
        toiNut.hidden = false; toiNut.className = 'th-chinh'; toiNut.textContent = i + 1 < hang.length ? 'Câu tiếp theo' : 'Xem kết quả'; toiNut.focus({ preventScroll: true });
      };
      the.querySelector('.th-chon').onclick = (e) => {
        const b = e.target.closest('button'); if (!b || da) return; const k = b.dataset.i;
        if (!c.nhieu) { chon.add(k); return cham(); }
        if (chon.has(k)) chon.delete(k); else chon.add(k); b.setAttribute('aria-pressed', chon.has(k)); the.querySelector('.th-kt').disabled = !chon.size;
      };
      if (c.nhieu) the.querySelector('.th-kt').onclick = cham;
    };
    ve();
    return () => { i++; if (i < hang.length) { ve(); veDau(the); } else het(dungNgay); };
  }

  // ── Ôn lại: vài câu từ những bài đã học, tới ngày hẹn mới hỏi (on-lai.js) ──
  async function onLai(l) {
    const toi = luot; khung('Ôn lại', `#lop-${l}`, `Lớp ${l}`, '<p class="th-cho">Đang mở câu ôn…</p>', l);
    const nay = homNay(), ve = `<a class="th-chinh" href="#lop-${l}">Về lớp ${l}</a>`; let ds, cau;
    try {
      const bai = await M.cacBai(l); ds = O.canOn(doc(), doc(KHO_ON), l, nay).map((so) => bai.find((b) => b.so === so)).filter(Boolean);
      const n = O.soCauMoiBai(ds.length);
      cau = (await Promise.all(ds.map(async (b) => (await M.bai(l, b.so, `${ma(l, b.so)}:on:${nay}`)).B.luyen.slice(0, n).map((c, i) => ({ ...c, bai: b, cuoi: i === n - 1 }))))).flat();
    } catch (e) { return toi === luot && loiTai(() => onLai(l)); }
    if (toi !== luot) return;
    if (!cau.length) { than.innerHTML = `<div class="th-hep"><p class="th-hoi">Hôm nay không có bài cần ôn. Em học bài mới nhé.</p>${ve}</div>`; return; }
    than.innerHTML = '<div class="th-bai"><p class="th-tenbai"></p><section class="th-the" aria-labelledby="thViec"></section><div class="th-duoi"><button type="button" class="th-chinh" id="thToi">Câu tiếp theo</button></div></div>';
    const the = than.querySelector('.th-the'), tenBai = than.querySelector('.th-tenbai'), quen = new Set();
    $('thToi').onclick = hoiLanLuot(the, $('thToi'), cau, {
      ten(i, c) { tenBai.textContent = `Bài ${c.bai.so}. ${c.bai.ten}`; return `Câu ${i + 1} trên ${cau.length}`; },
      /* Hẹn ngày ngay khi xong câu cuối của bài đó: em nghỉ giữa chừng thì phần đã ôn vẫn được tính. */
      bao(c, ok) { if (!ok) quen.add(c.bai); if (c.cuoi) henOn(ma(l, c.bai.so), !quen.has(c.bai)); },
      het(dung) {
        im(); tenBai.textContent = '';
        the.innerHTML = dau('Em ôn xong rồi', `Nhớ ngay ${dung} trên ${cau.length} câu.`) + (quen.size
          ? `<p class="th-hoi th-xemlai">Em nên xem lại, mai máy sẽ hỏi thêm:</p><ul class="th-dsxem">${[...quen].map((b) => `<li><a class="th-phu" href="#${ma(l, b.so)}">Bài ${b.so}. ${esc(b.ten)}</a></li>`).join('')}</ul>`
          : '<p class="th-loi dung">✓ Em nhớ hết. Mấy ngày nữa máy sẽ hỏi lại để em nhớ lâu.</p>');
        than.querySelector('.th-duoi').innerHTML = ve; veDau(the);
      },
    });
  }

  // ── Một bài học ──
  async function motBai(l, so) {
    const toi = luot; khung(`Bài ${so}`, `#lop-${l}`, `Lớp ${l}`, '<p class="th-cho">Đang mở bài…</p>', l);
    let ds, bai, noiDung; const d = doc(), hat = ma(l, so) + ':' + (d[ma(l, so)] || 0);
    try { [ds, noiDung] = await Promise.all([M.cacBai(l), M.bai(l, so, hat)]); bai = ds.find((b) => b.so === so); } catch (e) { return toi === luot && loiTai(() => motBai(l, so)); }
    if (toi !== luot) return;
    const { B, y, thu: hd } = noiDung;
    let buoc = 0, doan = null;
    document.title = `Bài ${so}. ${bai.ten} — ${M.trang}`;
    than.innerHTML = `<div class="th-bai"><p class="th-tenbai">${esc(bai.ten)}</p><ol class="th-chang" aria-label="Năm bước của bài">${BUOC.map((b) => `<li><span>${b}</span></li>`).join('')}</ol>
      <section class="th-the" aria-labelledby="thViec"></section><div class="th-duoi"><button type="button" class="th-phu" id="thLui">Quay lại</button><button type="button" class="th-chinh" id="thToi">Tiếp tục</button></div></div>`;
    const the = than.querySelector('.th-the'), toiNut = $('thToi'), luiNut = $('thLui');
    const mo = (xong, chu) => { toiNut.textContent = chu || (xong ? 'Tiếp tục' : 'Bỏ qua bước này'); toiNut.className = xong ? 'th-chinh' : 'th-phu'; };

    const VE = [
      function doanThu() {
        the.innerHTML = dau('Em đoán thử', 'Chưa học thì sai cũng không sao. Lát nữa em sẽ biết đáp án.') + cauHtml(B.doan) + chonHtml(B.doan) + '<p class="th-loi" role="status"></p>';
        const danh = () => { the.querySelectorAll('.th-chon button').forEach((x) => x.setAttribute('aria-pressed', B.doan.chon[x.dataset.i] === doan)); if (doan) the.querySelector('.th-loi').textContent = 'Em nhớ câu mình đoán nhé.'; mo(!!doan); };
        the.querySelector('.th-chon').onclick = (e) => { const b = e.target.closest('button'); if (b) { doan = B.doan.chon[b.dataset.i]; danh(); } };
        danh();
      },
      function thu() {
        mo(false);
        the.innerHTML = dau('Em tự tay thử', chu(hd.hoi)) + '<div></div>';
        window.TuHocThu.ve(the.lastElementChild, hd, () => mo(true));
      },
      function ghiNho() {
        mo(true); const dung = doan && B.doan.dung.includes(doan);
        the.innerHTML = dau('Nhớ 3 điều', '') + `<ol class="th-nho">${y.hoc.map((h) => `<li><p>${chu(h)}</p>${nghe(h)}</li>`).join('')}</ol>
          <div class="th-nhac"><b>Câu lúc đầu:</b> ${chu(B.doan.hoi)}${B.doan.hinh ? `<div class="th-minh">${B.doan.hinh}</div>` : ''}<p>${doan ? (dung ? '✓ Em đoán đúng: ' : `Em đoán: ${chu(doan)}. Đáp án là: `) : 'Đáp án là: '}<b>${chu(B.doan.dung[0])}</b></p><p>${chu(B.doan.vi)}</p></div>`;
      },
      function timLoi() {
        const c = B.suaLoi; mo(false);
        the.innerHTML = dau('Một bạn trả lời sai', 'Em chọn câu đúng để sửa giúp bạn.') + cauHtml(c) + `<p class="th-sai"><span>Bạn ấy chọn</span>${chu(c.sai)}</p>` + chonHtml(c) + '<p class="th-loi" role="status"></p>';
        the.querySelector('.th-chon').onclick = (e) => {
          const b = e.target.closest('button'); if (!b) return; const ok = c.dung.includes(c.chon[b.dataset.i]), p = the.querySelector('.th-loi');
          b.classList.add(ok ? 'dung' : 'xem'); p.className = 'th-loi ' + (ok ? 'dung' : 'xem'); p.innerHTML = ok ? `✓ Em sửa đúng rồi. ${chu(c.vi)}` : 'Câu này cũng chưa đúng. Em thử câu khác nhé.';
          if (ok) { the.querySelectorAll('.th-chon button').forEach((x) => { x.disabled = true; }); mo(true); } else b.disabled = true;
        };
      },
      function luyen() {
        const tong = B.luyen.length;
        tiepRieng = hoiLanLuot(the, toiNut, B.luyen, { ten: (i) => `Câu ${i + 1} trên ${tong}`, het: (dung) => het(dung, tong) });
      },
    ];
    let tiepRieng = null;
    const dauDe = () => veDau(the);
    function di(b) {
      im(); buoc = b; tiepRieng = null; toiNut.hidden = false;
      than.querySelectorAll('.th-chang li').forEach((x, i) => { x.className = i < b ? 'qua' : i === b ? 'nay' : ''; if (i === b) x.setAttribute('aria-current', 'step'); else x.removeAttribute('aria-current'); });
      luiNut.hidden = !b; VE[b]();
    }
    function het(dungNgay, tong) {
      im(); const x = doc(); x[ma(l, so)] = (x[ma(l, so)] || 0) + 1; ghi(x); henOn(ma(l, so), dungNgay === tong);
      const sau = ds.find((b) => b.so === so + 1);
      than.querySelectorAll('.th-chang li').forEach((e) => { e.className = 'qua'; e.removeAttribute('aria-current'); });
      the.innerHTML = dau(`Em học xong bài ${so}`, `Đúng ngay lần đầu ${dungNgay} trên ${tong} câu.${dungNgay < tong ? ' Câu nào sai, em đã được làm lại.' : ''}`) +
        `<div class="th-cuoi"><div><h3>Kể cho người nhà nghe</h3><p>${chu(y.hoc[0])}.</p><p>Em nói lại điều này bằng lời của mình và cho một ví dụ.</p></div><div><h3>Việc nhỏ nên làm</h3><p>${chu(y.chuanBi)}${/[.?!]$/.test(y.chuanBi) ? '' : '.'}</p><p>Nhìn ra xa một lúc cho mắt nghỉ nhé.</p></div></div>`;
      than.querySelector('.th-duoi').innerHTML = `<a class="th-phu" href="#lop-${l}">Về lớp ${l}</a>${sau ? `<a class="th-chinh" href="#${ma(l, sau.so)}">Học bài ${sau.so}</a>` : ''}`;
      dauDe();
    }
    toiNut.onclick = () => { if (tiepRieng) return tiepRieng(); di(buoc + 1); dauDe(); };
    luiNut.onclick = () => { di(buoc - 1); dauDe(); };
    di(0);
  }

  function phuHuynh() {
    khung('Bố mẹ và thầy cô', '#chon-lop', 'Chọn lớp', `<div class="th-hep">
      <section><h2>Mỗi bài đi qua năm bước</h2><ol class="th-nam"><li><b>Đoán.</b> Trả lời thử khi chưa học, không chấm điểm.</li><li><b>Thử.</b> Bấm, kéo, xếp để tự thấy.</li><li><b>Ghi nhớ.</b> Ba điều ngắn, có đáp án của câu đoán.</li><li><b>Tìm lỗi.</b> Sửa câu trả lời sai của một bạn.</li><li><b>Luyện.</b> Năm câu có giải thích. Câu sai được hỏi lại ở cuối.</li></ol></section>
      <section><h2>Ôn lại để nhớ lâu</h2><p>Hôm sau, trang của lớp hiện nút Ôn lại với vài câu từ bài đã học. Con nhớ thì máy hỏi thưa dần: sau 3, 7, 14 rồi 30 ngày. Con quên thì mai máy hỏi lại. Mỗi lượt nhiều nhất 5 câu.</p></section>
      <section><h2>Hỏi con một câu sau khi học</h2><ul><li>Hôm nay con học điều gì mới?</li><li>Con chỉ cho bố mẹ xem trên máy được không?</li><li>Nếu bạn con làm sai, con sẽ giải thích thế nào?</li></ul></section>
      <section><h2>Học bao lâu</h2><p>Mỗi buổi một hoặc hai bài, rồi cho mắt nghỉ. Không đếm giờ, không xếp hạng.</p></section>
      <section><h2>Thầy cô dùng trên lớp</h2><p>${M.thayCo}</p></section>
      <section><h2>Tiến độ lưu ở đâu</h2><p>Chỉ lưu trên máy này: bài nào đã học, học mấy lần, ngày nào ôn lại. Không có tên học sinh, không gửi đi đâu. Máy dùng chung thì xoá trước khi đổi người.</p><button type="button" class="th-phu" id="thXoa">Xoá tiến độ môn ${M.ten} trên máy này</button><p class="th-loi" role="status"></p></section></div>`);
    let chac = false; const x = $('thXoa');
    x.onclick = () => { if (!chac) { chac = true; x.textContent = 'Bấm lần nữa để xoá'; return; } try { localStorage.removeItem(KHO); localStorage.removeItem(KHO_ON); } catch (e) { /* máy chặn lưu */ } x.hidden = true; than.querySelector('.th-loi').textContent = 'Đã xoá tiến độ.'; };
  }

  function theoDiaChi(dau) {
    luot++;
    const h = location.hash, m = h.match(/^#lop-(\d)(?:-bai-(\d+)|-(on))?$/), so = m && +m[2], co = m && M.cacLop.includes(m[1]);
    if (co && so >= 1 && so <= M.soBai) motBai(+m[1], so); else if (co && m[3]) onLai(+m[1]); else if (co) motLop(+m[1]); else if (h === '#phu-huynh') phuHuynh(); else chonLop();
    if (dau !== true) { scrollTo(0, 0); $('thTen').focus({ preventScroll: true }); }
  }
  addEventListener('hashchange', theoDiaChi);
  theoDiaChi(true);
})();
