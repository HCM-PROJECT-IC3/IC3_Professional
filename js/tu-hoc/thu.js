/* ============================================================
   js/tu-hoc/thu.js — bước "Thử" của trang Tự học Tin: vẽ hoạt động vào một khung.
   TuHocThu.ve(khung, hoatDong, xong): xong() được gọi một lần khi em đã làm đủ để đi tiếp.
   Nội dung hoạt động: js/tu-hoc/noi-dung.js. Không gọi mạng, không lưu gì (mật khẩu gõ thử chỉ nằm trong ô).
   ============================================================ */
(function () {
  'use strict';
  const chu = (s) => window.TuHocMon.chu(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const xao = (a) => window.TuHocSoan.xao(a, Math.random);
  const N = '#14263B', NET = `stroke="${N}" stroke-width="4" stroke-linejoin="round"`;
  /** Dòng lời nhắn: loai = '' | 'dung' | 'xem'. */
  function noi(o, loi, loai) { const p = o.querySelector('.th-loi'); p.innerHTML = chu(loi); p.className = 'th-loi' + (loai ? ' ' + loai : ''); }
  const LOI = '<p class="th-loi" role="status"></p>';
  /** Gọi xong() khi đã bấm đủ `can` thứ khác nhau. */
  function dem(can, xong) { const s = new Set(); return (k) => { s.add(k); if (s.size === can) xong(); return s.size; }; }

  const KIEU = {
    // Từng món một, bấm vào nhóm đúng
    nhom(o, hd, xong) {
      const mon = xao(hd.mon); let i = 0;
      o.innerHTML = `<p class="th-dem"></p><p class="th-mon"></p><div class="th-gio">${hd.nhom.map((g, k) => `<button type="button" data-k="${k}"><b>${chu(g)}</b><span></span></button>`).join('')}</div>${LOI}`;
      const ve = () => { o.querySelector('.th-dem').textContent = i < mon.length ? `Món ${i + 1} trên ${mon.length}` : 'Xong cả rồi'; const m = o.querySelector('.th-mon'); m.innerHTML = i < mon.length ? chu(mon[i][0]) : 'Em xếp đúng hết.'; };
      o.querySelector('.th-gio').onclick = (e) => {
        const b = e.target.closest('button'); if (!b || i >= mon.length) return;
        const [ten, dung, vi] = mon[i];
        if (+b.dataset.k !== dung) return noi(o, `Em xem lại nhé. ${vi}`, 'xem');
        const ds = b.querySelector('span'); ds.innerHTML += (ds.textContent ? ', ' : '') + chu(ten);
        noi(o, `✓ Đúng. ${vi}`, 'dung'); i++; ve();
        if (i === mon.length) { o.querySelectorAll('.th-gio button').forEach((x) => { x.disabled = true; }); xong(); }
      };
      ve();
    },

    // Bấm các bước theo thứ tự
    thuTu(o, hd, xong) {
      let i = 0, ds = xao(hd.buoc.map((_, k) => k));
      if (ds.every((x, k) => x === k)) ds = ds.reverse();
      o.innerHTML = `<div class="th-hai"><div><p class="th-dem">Các bước còn lại</p><div class="th-buoc">${ds.map((k) => `<button type="button" data-k="${k}">${chu(hd.buoc[k])}</button>`).join('')}</div></div><div><p class="th-dem">Thứ tự của em</p><ol class="th-xep"></ol></div></div>${LOI}`;
      o.querySelector('.th-buoc').onclick = (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (+b.dataset.k !== i) return noi(o, 'Chưa tới bước này. Em nghĩ xem trước đó cần làm gì.', 'xem');
        const li = document.createElement('li'); li.innerHTML = chu(hd.buoc[i]); o.querySelector('.th-xep').append(li);
        const ke = b.nextElementSibling || b.previousElementSibling; b.remove(); if (ke) ke.focus({ preventScroll: true });
        i++;
        if (i === hd.buoc.length) { noi(o, '✓ Đúng thứ tự rồi. Em đọc lại một lượt nhé.', 'dung'); xong(); } else noi(o, `✓ Đúng bước ${i}.`, 'dung');
      };
    },

    may(o, hd, xong) {
      const BP = {
        manhinh: ['Màn hình', 'Màn hình cho em thấy hình và chữ. Đây là thiết bị xuất.'], thanmay: ['Thân máy', 'Bên trong có CPU, RAM và ổ lưu trữ. Đây là nơi máy xử lý mọi việc.'],
        banphim: ['Bàn phím', 'Bàn phím để gõ chữ và số vào máy. Đây là thiết bị nhập.'], chuot: ['Chuột', 'Chuột để chỉ và chọn trên màn hình. Đây là thiết bị nhập.'], loa: ['Loa', 'Loa phát ra âm thanh. Đây là thiết bị xuất.'],
      };
      const g = (k, s) => `<g role="button" tabindex="0" data-k="${k}" aria-label="${BP[k][0]}">${s}</g>`;
      o.innerHTML = `<svg class="th-hinh" viewBox="0 0 480 270">
        <path d="M10 246H470" ${NET}/>
        ${g('manhinh', `<rect x="110" y="16" width="210" height="140" rx="10" fill="#fff" ${NET}/><rect x="126" y="32" width="178" height="108" fill="#9FD0F5"/><path d="M200 156h30v26h34v10h-98v-10h34z" fill="#C8D3DF" ${NET}/>`)}
        ${g('thanmay', `<rect x="348" y="26" width="86" height="166" rx="8" fill="#0B5CAD" ${NET}/><path d="M364 50h54M364 68h54" stroke="#fff" stroke-width="6"/><circle cx="391" cy="160" r="11" fill="#FFD24A" ${NET}/>`)}
        ${g('banphim', `<rect x="110" y="204" width="210" height="36" rx="7" fill="#fff" ${NET}/><path d="M124 217h182M140 229h150" stroke="${N}" stroke-width="6" stroke-dasharray="12 6"/>`)}
        ${g('chuot', `<rect x="352" y="202" width="34" height="42" rx="17" fill="#FFD24A" ${NET}/><path d="M369 204v14" ${NET}/>`)}
        ${g('loa', `<rect x="38" y="98" width="48" height="94" rx="7" fill="#C8D3DF" ${NET}/><circle cx="62" cy="122" r="9" fill="${N}"/><circle cx="62" cy="160" r="15" fill="${N}"/>`)}
      </svg>${LOI}`;
      const them = dem(5, xong), chon = (e) => {
        const b = e.target.closest('g[data-k]'); if (!b) return;
        o.querySelectorAll('g[data-k]').forEach((x) => x.classList.toggle('chon', x === b));
        const c = them(b.dataset.k); noi(o, `${BP[b.dataset.k][0]}: ${BP[b.dataset.k][1]} (${c} trên 5)`, c === 5 ? 'dung' : '');
      };
      const s = o.querySelector('svg'); s.onclick = chon; s.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chon(e); } };
      noi(o, 'Có 5 bộ phận để bấm.');
    },

    url(o, hd, xong) {
      const P = [['https://', 'Giao thức. Chữ s cho biết đường truyền được mã hoá, người khác khó đọc trộm.'], ['www.example.edu.vn', 'Tên miền, giống như địa chỉ nhà của trang web. Đuôi .edu.vn thường của trường học.'],
        ['/thu-vien', 'Thư mục bên trong trang web, giống một căn phòng trong nhà.'], ['/sach-moi', 'Tên trang em đang mở trong thư mục đó.']];
      o.innerHTML = `<div class="th-url">${P.map((p, i) => `<button type="button" data-k="${i}">${p[0]}</button>`).join('')}</div>${LOI}`;
      const them = dem(4, xong);
      o.querySelector('.th-url').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; o.querySelectorAll('.th-url button').forEach((x) => x.setAttribute('aria-pressed', x === b)); const c = them(b.dataset.k); noi(o, `${P[b.dataset.k][1]} (${c} trên 4)`, c === 4 ? 'dung' : ''); };
      noi(o, 'Có 4 phần. Bấm phần nào trước cũng được.');
    },

    matKhau(o, hd, xong) {
      const D = [['Có từ 8 ký tự trở lên', (s) => s.length >= 8], ['Có chữ hoa (A, B, C)', (s) => s !== s.toLowerCase()], ['Có chữ thường (a, b, c)', (s) => s !== s.toUpperCase()], ['Có chữ số', (s) => /\d/.test(s)],
        ['Có ký hiệu, ví dụ ! @ # ?', (s) => /[^\p{L}\p{N}\s]/u.test(s)], ['Không có dãy dễ đoán như 123, abc, matkhau', (s) => s.length > 0 && !/123|abc|qwe|111|000|matkhau|password/i.test(s)]];
      o.innerHTML = `<label class="th-nhan">Mật khẩu thử<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40"></label><ul class="th-kiem">${D.map((d) => `<li>${d[0]}</li>`).join('')}</ul>${LOI}`;
      let roi = false; const li = [...o.querySelectorAll('li')], inp = o.querySelector('input');
      inp.oninput = () => {
        const kq = D.map((d) => d[1](inp.value)); li.forEach((x, i) => x.classList.toggle('dat', kq[i]));
        const c = kq.filter(Boolean).length;
        if (c === D.length) { noi(o, '✓ Mật khẩu này mạnh. Nhớ dùng mỗi tài khoản một mật khẩu khác nhau.', 'dung'); if (!roi) { roi = true; xong(); } } else noi(o, `Đạt ${c} trên ${D.length} điều.`);
      };
      noi(o, 'Mẹo: ghép vài từ em dễ nhớ, rồi thêm số và ký hiệu.');
    },

    dinhDang(o, hd, xong) {
      const st = { dam: 0, nghieng: 0, gach: 0, co: 22, mau: 0, can: 'left' }, MAU = [N, '#0B5CAD', '#B3420E'];
      const NUT = [['dam', '<b>B</b>', 'Chữ đậm'], ['nghieng', '<i>I</i>', 'Chữ nghiêng'], ['gach', '<u>U</u>', 'Gạch chân'], ['to', 'A+', 'Chữ to hơn'], ['nho', 'A−', 'Chữ nhỏ hơn'], ['mau', 'Màu', 'Đổi màu chữ'], ['left', 'Trái', 'Căn trái'], ['center', 'Giữa', 'Căn giữa'], ['right', 'Phải', 'Căn phải']];
      o.innerHTML = `<div class="th-nut">${NUT.map((b) => `<button type="button" data-k="${b[0]}" aria-label="${b[2]}">${b[1]}</button>`).join('')}</div><p class="th-giay">Trường em có cây bàng rất to.</p>${LOI}`;
      const them = dem(4, xong), g = o.querySelector('.th-giay');
      o.querySelector('.th-nut').onclick = (e) => {
        const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
        if (k === 'to' || k === 'nho') st.co = Math.max(14, Math.min(44, st.co + (k === 'to' ? 5 : -5))); else if (k === 'mau') st.mau = (st.mau + 1) % 3; else if (/left|center|right/.test(k)) st.can = k; else st[k] ^= 1;
        Object.assign(g.style, { fontWeight: st.dam ? 700 : 400, fontStyle: st.nghieng ? 'italic' : 'normal', textDecoration: st.gach ? 'underline' : 'none', fontSize: st.co + 'px', color: MAU[st.mau], textAlign: st.can });
        o.querySelectorAll('.th-nut button').forEach((x) => { const y = x.dataset.k; if (/dam|nghieng|gach/.test(y)) x.setAttribute('aria-pressed', !!st[y]); if (/left|center|right/.test(y)) x.setAttribute('aria-pressed', st.can === y); });
        const c = them(k); noi(o, `${NUT.find((x) => x[0] === k)[2]}.${c < 4 ? ` Thử thêm ${4 - c} nút khác nhé.` : ' Trong Word, các nút này nằm ở thẻ Home.'}`, c >= 4 ? 'dung' : '');
      };
    },

    bangTinh(o, hd, xong) {
      const T = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư'];
      o.innerHTML = `<table class="th-bang"><tr><th></th><th>A</th><th>B</th></tr><tr><th>1</th><td>Ngày</td><td>Số trang sách</td></tr>${T.map((t, i) => `<tr><th>${i + 2}</th><td>${t}</td><td><input type="number" min="0" max="50" value="${[5, 8, 3][i]}" aria-label="Ô B${i + 2}, ${t}"></td></tr>`).join('')}<tr><th>5</th><td>Tổng</td><td><b class="th-tong"></b></td></tr></table><p class="th-dem">Ô B5 chứa công thức =SUM(B2:B4)</p>${LOI}`;
      const them = dem(2, xong), I = [...o.querySelectorAll('input')], ve = () => { o.querySelector('.th-tong').textContent = I.reduce((s, x) => s + (+x.value || 0), 0); };
      I.forEach((x, i) => { x.oninput = () => { ve(); const c = them(i); noi(o, c < 2 ? 'Tổng đổi ngay. Em sửa thêm một ô khác nhé.' : '✓ Em không phải cộng lại. Công thức tự tính.', c < 2 ? '' : 'dung'); }; });
      ve();
    },

    timKiem(o, hd, xong) {
      const TR = [['Cách nuôi mèo', 1, 0], ['Cách nuôi chó', 0, 1], ['Mèo và chó sống chung', 1, 1], ['Các giống chó nhỏ', 0, 1], ['Vì sao mèo thích hộp', 1, 0], ['Trồng rau trên sân thượng', 0, 0]];
      const L = { AND: ['mèo AND chó', (m, c) => m && c, 'AND: trang phải có cả hai từ. Kết quả ít đi.'], OR: ['mèo OR chó', (m, c) => m || c, 'OR: có một trong hai từ là được. Kết quả nhiều lên.'], NOT: ['mèo NOT chó', (m, c) => m && !c, 'NOT: có mèo nhưng bỏ trang có chó.'] };
      o.innerHTML = `<div class="th-nut">${Object.keys(L).map((k) => `<button type="button" data-k="${k}">${L[k][0]}</button>`).join('')}</div><ul class="th-trang">${TR.map((t) => `<li>${t[0]}</li>`).join('')}</ul>${LOI}`;
      const them = dem(3, xong), li = [...o.querySelectorAll('li')];
      o.querySelector('.th-nut').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const l = L[b.dataset.k]; o.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); let c = 0; li.forEach((x, i) => { const co = !!l[1](TR[i][1], TR[i][2]); c += co; x.classList.toggle('bo', !co); }); const d = them(b.dataset.k); noi(o, `Còn ${c} trang. ${l[2]}`, d === 3 ? 'dung' : ''); };
      noi(o, 'Có 6 trang. Em đoán xem mỗi cách tìm còn lại mấy trang.');
    },

    timThay(o, hd, xong) {
      const GOC = 'Lan có một con mèo. Con mèo của Lan tên là Mun. Buổi trưa, mèo thích nằm phơi nắng.'; let van = GOC, roi = false;
      o.innerHTML = `<p class="th-giay"></p><div class="th-hang"><label class="th-nhan">Tìm<input data-t autocomplete="off" maxlength="20" placeholder="mèo"></label><label class="th-nhan">Thay bằng<input data-m autocomplete="off" maxlength="20" placeholder="thỏ"></label></div><div class="th-nut"><button type="button" data-k="thay">Thay tất cả</button><button type="button" data-k="lai">Làm lại từ đầu</button></div>${LOI}`;
      const g = o.querySelector('.th-giay'), tim = o.querySelector('[data-t]'), moi = o.querySelector('[data-m]');
      const ve = () => { const t = tim.value; g.innerHTML = t ? van.split(t).map(esc).join(`<mark>${esc(t)}</mark>`) : esc(van); return t ? van.split(t).length - 1 : 0; };
      tim.oninput = () => { const c = ve(); noi(o, tim.value ? `Tìm thấy ${c} chỗ.` : ''); };
      o.querySelector('.th-nut').onclick = (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.k === 'lai') { van = GOC; tim.value = moi.value = ''; ve(); return noi(o, 'Gõ từ cần tìm, ví dụ: mèo.'); }
        const c = ve(); if (!c) return noi(o, tim.value ? 'Không có từ này trong đoạn văn. Em xem lại dấu và chữ hoa.' : 'Em gõ từ cần tìm trước.', 'xem');
        if (!moi.value) return noi(o, 'Em gõ từ muốn thay vào.', 'xem');
        van = van.split(tim.value).join(moi.value); g.innerHTML = van.split(moi.value).map(esc).join(`<mark>${esc(moi.value)}</mark>`);
        noi(o, `✓ Đã thay ${c} chỗ trong một lần bấm. Trong Word, phím tắt là Ctrl + H.`, 'dung'); if (!roi) { roi = true; xong(); }
      };
      ve(); noi(o, 'Gõ từ cần tìm, ví dụ: mèo.');
    },

    khoangCach(o, hd, xong) {
      o.innerHTML = `<svg class="th-hinh" viewBox="0 0 480 190" aria-hidden="true"><path d="M10 170H470" ${NET}/><circle cx="56" cy="72" r="32" fill="#F3C9A5" ${NET}/><path d="M24 70c0-44 64-44 64-6-20 2-34-4-40-14-4 10-12 18-24 20z" fill="${N}"/><circle cx="74" cy="76" r="4" fill="${N}"/><path d="M56 104v66" stroke="#0B5CAD" stroke-width="40"/><g data-mh><rect x="0" y="26" width="16" height="92" rx="4" fill="#9FD0F5" ${NET}/><path d="M16 74h16v96" fill="none" ${NET}/></g><path data-do d="" stroke="#B3420E" stroke-width="4" stroke-dasharray="8 6"/></svg><label class="th-nhan"><span></span><input type="range" min="20" max="100" step="5" value="25"></label>${LOI}`;
      let roi = false; const r = o.querySelector('input');
      const ve = (dau) => {
        const v = +r.value, x = 96 + v * 3.2, ok = v >= 50 && v <= 75; o.querySelector('[data-mh]').setAttribute('transform', `translate(${x} 0)`); o.querySelector('[data-do]').setAttribute('d', `M90 76H${x - 4}`);
        o.querySelector('.th-nhan span').textContent = `Khoảng cách: ${v} cm`;
        noi(o, v < 50 ? 'Gần quá, mắt mau mỏi. Em kéo màn hình ra xa.' : ok ? '✓ Vừa rồi: khoảng 50 đến 75 cm, dài bằng một cánh tay.' : 'Xa quá, em phải nheo mắt hoặc chồm người tới.', ok ? 'dung' : 'xem');
        if (ok && !dau && !roi) { roi = true; xong(); }
      };
      r.oninput = () => ve(); ve(true);
    },

    mang(o, hd, xong) {
      const D = { net: 'Dây từ Internet tới bộ định tuyến', a: 'Dây tới máy An', b: 'Dây tới máy Bình' }, on = { net: true, a: true, b: true };
      o.innerHTML = `<svg class="th-hinh" viewBox="0 0 480 250" aria-hidden="true">
        <path data-d="net" d="M116 70H214"/><path data-d="a" d="M250 96V180H140"/><path data-d="b" d="M270 96V180H350"/>
        <ellipse cx="70" cy="70" rx="58" ry="38" fill="#9FD0F5" ${NET}/><text x="70" y="77">Internet</text>
        <rect x="212" y="46" width="98" height="50" rx="9" fill="#FFD24A" ${NET}/><path d="M232 46V20M290 46V20" ${NET}/><text x="261" y="78">Router</text>
        <rect x="42" y="146" width="98" height="68" rx="8" fill="#fff" ${NET}/><text x="91" y="187">An</text><rect x="350" y="146" width="98" height="68" rx="8" fill="#fff" ${NET}/><text x="399" y="187">Bình</text>
      </svg><div class="th-nut">${Object.keys(D).map((k) => `<button type="button" data-k="${k}" aria-pressed="true"></button>`).join('')}</div>${LOI}`;
      const them = dem(3, xong), ve = () => {
        o.querySelectorAll('[data-d]').forEach((p) => p.classList.toggle('rut', !on[p.dataset.d])); o.querySelectorAll('button').forEach((b) => { b.textContent = `${D[b.dataset.k]}: ${on[b.dataset.k] ? 'đang cắm' : 'đã rút'}`; b.setAttribute('aria-pressed', on[b.dataset.k]); });
        const m = (k) => (on.net && on[k] ? 'vào được Internet' : 'không vào được Internet');
        return `Máy An ${m('a')}. Máy Bình ${m('b')}.${!on.net && on.a && on.b ? ' Hai máy vẫn gửi bài cho nhau được qua mạng trong nhà.' : ''}`;
      };
      const doi = (k) => { on[k] = !on[k]; const s = ve(), c = them(k); noi(o, s, c === 3 ? 'dung' : ''); };
      o.querySelector('.th-nut').onclick = (e) => { const b = e.target.closest('button'); if (b) doi(b.dataset.k); };
      o.querySelector('svg').onclick = (e) => { const p = e.target.closest('[data-d]'); if (p) doi(p.dataset.d); };
      noi(o, ve());
    },

    cc(o, hd, xong) {
      const K = { NC: 'NC: không dùng để bán', SA: 'SA: chia sẻ lại cùng giấy phép', ND: 'ND: không được sửa' }, on = { NC: false, SA: false, ND: false };
      o.innerHTML = `<div class="th-nut"><button type="button" disabled aria-pressed="true">BY: ghi tên tác giả (luôn có)</button>${Object.keys(K).map((k) => `<button type="button" data-k="${k}">${K[k]}</button>`).join('')}</div><p class="th-mon th-cc"></p><ul class="th-kiem"></ul>${LOI}`;
      const them = dem(3, xong), ve = () => {
        o.querySelectorAll('[data-k]').forEach((b) => b.setAttribute('aria-pressed', on[b.dataset.k]));
        o.querySelector('.th-cc').textContent = 'CC BY' + (on.NC ? '-NC' : '') + (on.SA ? '-SA' : '') + (on.ND ? '-ND' : '');
        o.querySelector('ul').innerHTML = [[1, 'Dùng tranh của em, có ghi tên em'], [!on.NC, 'In tranh lên áo để bán'], [!on.ND, 'Tô lại màu rồi đăng bản mới'], [!on.ND && !on.SA, 'Đăng bản đã sửa với giấy phép khác']].map((x) => `<li class="${x[0] ? 'dat' : ''}">${x[1]}: ${x[0] ? 'được' : 'không được'}</li>`).join('');
      };
      o.querySelector('.th-nut').onclick = (e) => {
        const k = e.target.closest('button')?.dataset.k; if (!k) return; on[k] = !on[k]; let s = on[k] ? `Đã thêm ${K[k]}.` : `Đã bỏ ${k}.`;
        if (k === 'SA' && on.SA && on.ND) { on.ND = false; s += ' ND tự tắt, vì đã cấm sửa thì không có bản mới để chia sẻ lại.'; } if (k === 'ND' && on.ND && on.SA) { on.SA = false; s += ' SA tự tắt, vì đã cấm sửa thì không có bản mới để chia sẻ lại.'; }
        ve(); noi(o, s, them(k) === 3 ? 'dung' : '');
      };
      ve(); noi(o, 'Em thử cả ba ký hiệu nhé.');
    },
  };

  window.TuHocThu = {
    /** Môn khác thêm kiểu hoạt động của mình (toan-thu.js). */
    them(kieu, ve) { KIEU[kieu] = ve; },
    ve(o, hd, xong) { o.className = 'th-thu th-' + hd.kieu; KIEU[hd.kieu](o, hd, xong); },
  };
})();
