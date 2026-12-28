/* ============================================================
   js/tro-giup/lam-mau.js — "Ram làm mẫu": màn hình mô phỏng, bàn tay bấm từng bước, robot Ram đứng cạnh nói việc cần làm.
     EduLamMau.mo(ten, { xong }) — ten: 'on' (bài ôn luyện) · 'thi' (bài kiểm tra) · dạng câu của js/quiz-engine.js (single, matching…)
     EduLamMau.co(ten) → có bài mẫu không. xong(): chạy khi em xem tới bước cuối rồi bấm "Em đã hiểu".
   Em tự bấm Tiếp, không tự chạy. Vẽ bằng HTML nên không tải video, không gọi mạng. Mọi câu trong đây là câu ví dụ.
   Bảng BAI: mỗi bước { canh, chu, tay: nơi bàn tay tới, keo: kéo tới đâu, chi: chỉ trỏ (không bấm), lam: màn hình đổi gì }.
   ============================================================ */
(function (global) {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const yen = () => !!(global.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ── Các màn mô phỏng ──
  const khungBai = (ruot, o) => { o = o || {}; return `<div class="lm-dau"><b class="m-cau">${o.cau || 'Câu ví dụ'}</b><i class="m-vach"><i></i></i>${o.gio ? '<span class="m-gio">34:20</span>' : ''}<span class="m-nut m-nop">Nộp bài</span></div>
    <div class="lm-cau">${ruot}</div>
    <div class="lm-chan"><span class="m-nut m-co">Đánh dấu</span>${o.gio ? '' : '<span class="m-nut m-kt">Kiểm tra</span>'}<span class="m-nut m-chinh m-tiep">Câu tiếp</span></div>`; };
  const chonMot = (de, ds) => `<p class="m-de">${de}</p>${ds.map((x, i) => `<span class="m-o m-o${i + 1}"><i></i>${x}</span>`).join('')}<p class="m-giai" hidden></p>`;
  const PHIM = chonMot('Thiết bị nào dùng để gõ chữ?', ['Loa', 'Bàn phím', 'Màn hình']);
  const CANH = {
    sanh: () => { const b = global.EduLobbyBai && global.EduLobbyBai.dangChon().b; return `<div class="lm-trang"><small>Bài hôm nay</small><b class="m-ten">${esc(b ? `${b.nhan}. ${b.ten}`.replace(/^(Ôn tập|Kiểm tra)\. /, '') : 'Tên bài của em')}</b>
      <div class="m-nho"><b>Cần nhớ</b><i></i><i></i><i></i></div><div class="m-hang"><span class="m-nut m-chinh m-bat">Bắt đầu</span><span class="m-nut m-khac">Chọn bài khác</span></div></div>`; },
    chon: () => `<div class="lm-trang"><div class="m-tab">${['Bài học', 'Ôn tập', 'Kiểm tra', 'Chủ đề'].map((x, i) => `<span class="m-nut m-t${i + 1}${i ? '' : ' is-chon'}">${x}</span>`).join('')}</div>
      <span class="m-chonbai">Chọn bài</span><div class="m-tab m-hai"><span class="m-nut m-on is-chon">Ôn luyện</span><span class="m-nut m-thi">Kiểm tra</span></div>
      <span class="m-camket"><i></i>Cam kết làm bài nghiêm túc</span><span class="m-nut m-chinh m-bat is-khoa">Bắt đầu</span></div>`,
    bai: () => khungBai(PHIM, { cau: 'Câu 1/12' }),
    thi: () => khungBai(PHIM, { cau: 'Câu 1/12', gio: 1 }),
    mot: () => khungBai(PHIM),
    nhieu: () => khungBai(chonMot('Chọn 2 thiết bị nhập.', ['Chuột', 'Máy in', 'Bàn phím'])),
    dungsai: () => khungBai(`<p class="m-de">Mỗi câu sau đúng hay sai?</p>${['Loa phát ra âm thanh.', 'Máy in dùng để gõ chữ.'].map((x, i) => `<span class="m-dong"><em>${x}</em><span class="m-nut m-d${i + 1}">Đúng</span><span class="m-nut m-s${i + 1}">Sai</span></span>`).join('')}`),
    noi: () => khungBai(`<p class="m-de">Nối thiết bị với việc nó làm.</p><div class="m-cot"><div><span class="m-o m-l1">Loa</span><span class="m-o m-l2">Máy in</span></div><div><span class="m-o m-r1">In ra giấy</span><span class="m-o m-r2">Phát âm thanh</span></div><svg aria-hidden="true"></svg></div>`),
    nhom: () => khungBai(`<p class="m-de">Xếp mỗi thẻ vào đúng nhóm.</p><div class="m-the"><span class="m-o m-x1">Chuột</span><span class="m-o m-x2">Loa</span></div><div class="m-cot m-nhom"><div class="m-n1"><b>Thiết bị nhập</b></div><div class="m-n2"><b>Thiết bị xuất</b></div></div>`),
    thutu: () => khungBai(`<p class="m-de">Xếp các bước mở một trang web.</p><div class="m-xep"><span class="m-o m-b2">Gõ địa chỉ trang</span><span class="m-o m-b1">Mở trình duyệt</span><span class="m-o m-b3">Nhấn Enter</span></div>`),
    dien: () => khungBai(`<p class="m-de">Kéo từ vào chỗ trống.</p><p class="m-cautrong">Nhấn phím <span class="m-trong"></span> để xuống dòng.</p><div class="m-the"><span class="m-o m-x1">Enter</span><span class="m-o m-x2">Shift</span></div>`),
    tu: () => khungBai(`<p class="m-de">Chọn từ cho chỗ trống.</p><p class="m-cautrong">Nhấn phím <span class="m-tab"><span class="m-nut m-w1">Enter</span><span class="m-nut m-w2">Shift</span></span> để xuống dòng.</p>`),
    hinh: () => khungBai(`<p class="m-de">Bấm vào nút Lưu trong hình.</p><div class="m-hinh"><svg viewBox="0 0 240 90" aria-hidden="true"><rect x="2" y="2" width="236" height="86" rx="8" fill="#fff" stroke="#2b3648" stroke-width="3"/><rect x="2" y="2" width="236" height="34" rx="8" fill="#cfe0ee" stroke="#2b3648" stroke-width="3"/><g fill="#2b3648"><path d="M18 11h16l4 4v14H18z"/><path d="M62 19h16v4H62zM68 13h4v16h-4z"/><path d="M104 12h16v5h-16zM104 20h22v4h-22z"/></g><path fill="#fff" d="M22 12h9v5h-9zM22 21h11v7H22z"/><path stroke="#b7c3cf" stroke-width="4" d="M20 52h190M20 68h130"/></svg><i class="m-cho"></i></div>`),
    ketqua: () => '<div class="lm-trang m-kq"><small>Em đã nộp bài</small><b class="m-ten">Đúng 10 trên 12 câu</b><span class="m-kq-d"><i></i>Xem lại từng câu và lời giải thích</span><span class="m-kq-d"><i></i>Luyện lại câu sai</span></div>',
  };

  const chon = (s) => (q) => q(s).classList.add('is-chon');
  const doi = (bo, s) => (q) => { q(bo).classList.remove('is-chon'); q(s).classList.add('is-chon'); };
  const noi = (a, b, mau) => (q, san) => { // vẽ dây từ ô trái sang ô phải
    const sv = q('.m-cot svg'), g = sv.getBoundingClientRect(), x = q(a).getBoundingClientRect(), y = q(b).getBoundingClientRect(), k = san.k;
    [a, b].forEach((s) => { q(s).classList.add('is-chon'); q(s).style.setProperty('--c', mau); });
    sv.insertAdjacentHTML('beforeend', `<path d="M${(x.right - g.left) / k} ${(x.top + x.height / 2 - g.top) / k}L${(y.left - g.left) / k} ${(y.top + y.height / 2 - g.top) / k}" stroke="${mau}" stroke-width="4" stroke-linecap="round"/>`);
  };
  const dua = (a, b) => (q) => { const e = q(a); e.classList.remove('is-chon'); q(b).appendChild(e); };

  const BAI = {
    on: { ten: 'Cách làm bài ôn luyện', buoc: [
      { canh: 'sanh', chu: 'Đọc ba ý ở phần Cần nhớ trước khi vào bài.', tay: '.m-nho', chi: 1, lam: (q) => q('.m-nho').classList.add('is-soi') },
      { chu: 'Bấm nút Bắt đầu để vào bài.', tay: '.m-bat', lam: chon('.m-bat') },
      { canh: 'bai', chu: 'Đọc hết câu hỏi, rồi bấm vào đáp án em chọn.', tay: '.m-o2', lam: chon('.m-o2') },
      { chu: 'Bấm Kiểm tra để biết đúng hay sai. Mỗi câu chỉ kiểm tra được một lần, nên em nghĩ kĩ rồi hãy bấm.', tay: '.m-kt', lam: (q) => { q('.m-o2').classList.add('is-dung'); const g = q('.m-giai'); g.hidden = false; g.textContent = 'Đúng rồi. Bàn phím dùng để gõ chữ và số.'; } },
      { chu: 'Đọc lời giải thích xong thì bấm Câu tiếp.', tay: '.m-tiep', lam: (q) => { q('.m-cau').textContent = 'Câu 2/12'; q('.m-vach i').style.width = '9%'; } },
      { chu: 'Làm đủ các câu thì bấm Nộp bài để xem kết quả.', tay: '.m-nop', lam: chon('.m-nop') },
      { canh: 'ketqua', chu: 'Câu nào sai, em xem lại lời giải thích rồi luyện lại câu đó.', tay: '.m-kq-d', chi: 1 },
    ] },
    thi: { ten: 'Cách làm bài kiểm tra', buoc: [
      { canh: 'sanh', chu: 'Bấm Chọn bài khác, ở cạnh nút Bắt đầu.', tay: '.m-khac', lam: chon('.m-khac') },
      { canh: 'chon', chu: 'Chọn nhóm Kiểm tra, rồi chọn bài thầy cô giao.', tay: '.m-t3', lam: (q) => { doi('.m-t1', '.m-t3')(q); q('.m-chonbai').textContent = 'Kiểm tra HK1'; } },
      { chu: 'Bấm chế độ Kiểm tra. Ở chế độ này, bài được tính giờ.', tay: '.m-thi', lam: doi('.m-on', '.m-thi') },
      { chu: 'Đọc lời cam kết, rồi đánh dấu vào ô.', tay: '.m-camket i', lam: (q) => { q('.m-camket').classList.add('is-chon'); q('.m-bat').classList.remove('is-khoa'); } },
      { chu: 'Bấm Bắt đầu. Trang sẽ mở toàn màn hình, em giữ nguyên cho đến khi nộp bài.', tay: '.m-bat', lam: chon('.m-bat') },
      { canh: 'thi', chu: 'Câu nào chưa chắc, em bấm Đánh dấu và làm câu khác trước.', tay: '.m-co', lam: (q) => { q('.m-co').classList.add('is-chon'); q('.m-co').textContent = 'Đã đánh dấu'; } },
      { chu: 'Xem lại các câu đã đánh dấu, rồi bấm Nộp bài trước khi hết giờ.', tay: '.m-nop', lam: chon('.m-nop') },
    ] },
    single: { ten: 'Câu chọn một đáp án', buoc: [
      { canh: 'mot', chu: 'Đọc hết câu hỏi trước, đừng vội chọn.', tay: '.m-de', chi: 1 },
      { chu: 'Bấm vào đáp án em chọn.', tay: '.m-o1', lam: chon('.m-o1') },
      { chu: 'Muốn đổi thì bấm đáp án khác. Máy tự bỏ đáp án cũ.', tay: '.m-o2', lam: doi('.m-o1', '.m-o2') },
    ] },
    multi: { ten: 'Câu chọn nhiều đáp án', buoc: [
      { canh: 'nhieu', chu: 'Câu này ghi rõ cần chọn mấy đáp án.', tay: '.m-de', chi: 1 },
      { chu: 'Bấm đáp án thứ nhất.', tay: '.m-o1', lam: chon('.m-o1') },
      { chu: 'Bấm tiếp cho đủ số đáp án. Bấm lần nữa vào ô đã chọn thì bỏ chọn.', tay: '.m-o3', lam: chon('.m-o3') },
    ] },
    truefalse: { ten: 'Câu Đúng hay Sai', buoc: [
      { canh: 'dungsai', chu: 'Đọc dòng thứ nhất, rồi bấm Đúng hoặc Sai ở cuối dòng.', tay: '.m-d1', lam: chon('.m-d1') },
      { chu: 'Làm tiếp dòng sau. Chọn đủ mọi dòng thì câu mới tính là đã làm.', tay: '.m-s2', lam: chon('.m-s2') },
    ] },
    matching: { ten: 'Câu nối cột', buoc: [
      { canh: 'noi', chu: 'Bấm một ô ở cột bên trái.', tay: '.m-l1', lam: chon('.m-l1') },
      { chu: 'Bấm ô phù hợp ở cột bên phải. Hai ô được nối với nhau.', tay: '.m-r2', lam: noi('.m-l1', '.m-r2', '#1f78c8') },
      { chu: 'Nối tiếp cho hết. Em kéo dây từ trái sang phải cũng được.', tay: '.m-l2', keo: '.m-r1', lam: noi('.m-l2', '.m-r1', '#d9771c') },
    ] },
    classify: { ten: 'Câu xếp vào nhóm', buoc: [
      { canh: 'nhom', chu: 'Bấm vào một thẻ.', tay: '.m-x1', lam: chon('.m-x1') },
      { chu: 'Bấm vào nhóm của thẻ đó. Thẻ chuyển vào nhóm.', tay: '.m-n1', lam: dua('.m-x1', '.m-n1') },
      { chu: 'Em kéo thẻ thả vào nhóm cũng được.', tay: '.m-x2', keo: '.m-n2', lam: dua('.m-x2', '.m-n2') },
    ] },
    ordering: { ten: 'Câu xếp thứ tự', buoc: [
      { canh: 'thutu', chu: 'Tìm bước đầu tiên và bước cuối cùng trước.', tay: '.m-b1', chi: 1 },
      { chu: 'Kéo dòng lên hoặc xuống cho đúng chỗ.', tay: '.m-b1', keo: '.m-b2', lam: (q) => { q('.m-xep').prepend(q('.m-b1')); q('.m-b1').classList.add('is-chon'); } },
    ] },
    dragfill: { ten: 'Câu kéo từ vào chỗ trống', buoc: [
      { canh: 'dien', chu: 'Đọc cả câu để biết chỗ trống cần từ gì.', tay: '.m-cautrong', chi: 1 },
      { chu: 'Kéo từ em chọn vào chỗ trống. Bấm từ rồi bấm chỗ trống cũng được.', tay: '.m-x1', keo: '.m-trong', lam: dua('.m-x1', '.m-trong') },
    ] },
    selectfill: { ten: 'Câu chọn từ cho chỗ trống', buoc: [
      { canh: 'tu', chu: 'Đọc cả câu để biết chỗ trống cần từ gì.', tay: '.m-cautrong', chi: 1 },
      { chu: 'Bấm vào từ em chọn, rồi đọc lại cả câu.', tay: '.m-w1', lam: chon('.m-w1') },
    ] },
    hotspot: { ten: 'Câu bấm trên hình', buoc: [
      { canh: 'hinh', chu: 'Đọc xem câu hỏi cần tìm chỗ nào trong hình.', tay: '.m-de', chi: 1 },
      { chu: 'Bấm thẳng vào chỗ đó. Bấm lại lần nữa thì bỏ chọn.', tay: '.m-cho', lam: chon('.m-cho') },
    ] },
  };
  BAI.list = Object.assign({}, BAI.selectfill, { ten: 'Câu chọn trong danh sách' });

  // ── Trình chiếu ──
  let hop = null, el = {}, ram = null, bai = null, i = 0, luot = 0, xong = null, truoc = null;
  function dung() {
    hop = document.createElement('dialog');
    hop.className = 'lm'; hop.setAttribute('aria-labelledby', 'lmTen');
    hop.innerHTML = `<header class="lm-h"><h2 id="lmTen"></h2><button type="button" class="lm-x" aria-label="Đóng phần làm mẫu"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></header>
      <div class="lm-than"><div class="lm-man" aria-hidden="true"><div class="lm-kinh"></div><svg class="lm-tay" viewBox="0 0 34 40"><path d="M11 5.500a3.500 3.500 0 0 1 7 0V17l9.500 2.200a4.500 4.500 0 0 1 3.500 5.200L29.500 33a6 6 0 0 1-6 5h-6.700a7 7 0 0 1-5.600-2.900L3.600 25a3.200 3.200 0 0 1 4.900-4.100L11 23.400z" fill="#fff" stroke="#22303f" stroke-width="2.600" stroke-linejoin="round"/></svg></div>
        <div class="lm-noi"><p class="lm-chu" aria-live="polite"></p><span class="lm-ram"></span></div></div>
      <footer class="lm-c"><span class="lm-buoc"></span><button type="button" class="lm-lai">Xem lại bước này</button><button type="button" class="lm-lui">Trước</button><button type="button" class="lm-toi">Tiếp</button></footer>`;
    document.body.appendChild(hop);
    const q = (s) => hop.querySelector(s);
    el = { ten: q('#lmTen'), man: q('.lm-man'), kinh: q('.lm-kinh'), tay: q('.lm-tay'), chu: q('.lm-chu'), buoc: q('.lm-buoc'), lui: q('.lm-lui'), toi: q('.lm-toi') };
    ram = global.EduRam ? global.EduRam.dung(q('.lm-ram')) : { lam() {} };
    q('.lm-x').addEventListener('click', () => hop.close());
    q('.lm-lai').addEventListener('click', () => ve());
    el.lui.addEventListener('click', () => { if (i > 0) { i--; ve(); } });
    el.toi.addEventListener('click', () => { if (i < bai.buoc.length - 1) { i++; ve(); } else { const f = xong; if (f) truoc = null; /* xong() tự đặt con trỏ vào nút cần bấm */ hop.close(); if (f) f(); } });
    hop.addEventListener('click', (e) => { if (e.target === hop) hop.close(); });
    hop.addEventListener('close', () => { luot++; el.kinh.innerHTML = ''; if (truoc && truoc.isConnected) truoc.focus({ preventScroll: true }); });
    // phím tắt của màn làm bài không chạy khi đang xem mẫu; mũi tên trái phải để lật bước
    hop.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' && i < bai.buoc.length - 1) el.toi.click(); if (e.key === 'ArrowLeft') el.lui.click(); if (e.key !== 'Escape') e.stopPropagation(); });
  }
  const cho = (t) => new Promise((r) => setTimeout(r, yen() ? 0 : t));
  const san = { k: 1 };
  const tim = (s) => el.kinh.querySelector(s);
  function toiCho(s) { // đầu ngón tay đặt ở góc dưới bên phải của ô, chừa chữ cho em đọc
    const g = el.man.getBoundingClientRect(), r = tim(s).getBoundingClientRect();
    const x = r.left - g.left + Math.min(r.width * .84, 230), y = r.top - g.top + Math.min(r.height * .74, 60);
    el.tay.style.transform = `translate(${Math.round(x - 14)}px, ${Math.round(y - 4)}px)`;
  }
  async function ve() {
    const l = ++luot, b = bai.buoc[i];
    let dau = i; while (dau > 0 && !bai.buoc[dau].canh) dau--;
    el.kinh.innerHTML = CANH[bai.buoc[dau].canh]();
    for (let k = dau; k < i; k++) if (bai.buoc[k].lam) bai.buoc[k].lam(tim, san); // dựng lại kết quả các bước trước
    el.chu.textContent = b.chu;
    el.buoc.textContent = `Bước ${i + 1} trên ${bai.buoc.length}`;
    el.lui.disabled = i === 0; el.toi.textContent = i === bai.buoc.length - 1 ? 'Em đã hiểu' : 'Tiếp';
    el.tay.classList.remove('is-nhan');
    ram.lam(i === bai.buoc.length - 1 ? 'vui' : b.chi ? 'chi' : 'noi', 1);
    await cho(350); if (l !== luot) return;
    toiCho(b.tay); await cho(750); if (l !== luot) return;
    if (!b.chi) { el.tay.classList.add('is-nhan'); await cho(220); if (l !== luot) return; }
    if (b.keo) { const e = tim(b.tay); e.classList.add('is-keo'); toiCho(b.keo); await cho(750); if (l !== luot) return; e.classList.remove('is-keo'); }
    if (b.lam) b.lam(tim, san);
    el.tay.classList.remove('is-nhan');
  }
  function mo(ten, o) {
    if (!BAI[ten]) return false;
    if (!hop) dung();
    bai = BAI[ten]; i = 0; xong = o && o.xong; truoc = document.activeElement;
    el.ten.textContent = bai.ten;
    el.tay.style.transform = 'translate(45%, 60%)';
    if (!hop.open) hop.showModal();
    el.toi.focus({ preventScroll: true });
    ve();
    return true;
  }
  global.EduLamMau = { mo, co: (t) => !!BAI[t], BAI };
})(window);
