/* ============================================================
   js/arena/arena-entry.js — nút "Đấu trường" và dải "Sân trường" ở sảnh index.html.
   Nút mở arena.html với ĐÚNG bộ câu đang chọn ở sảnh (Chương trình / Cấp độ /
   Bài), hoặc đề giáo viên nếu trang đang mở bằng link ?de= → vào thẳng Phòng Tin học.
   Dải Sân trường: nhân vật và "Việc của em" đọc từ hồ sơ Đấu trường trên máy này
   (localStorage eduquiz_arena_v1, cùng luật arena-ban-core.js) → bấm là vào sân.
   Chỉ đọc localStorage, 0 mạng, 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';

  const MIX = /^__RANDOM_MIX/; // "Tổng hợp" ở sảnh → Đấu trường trộn mọi chủ đề
  function arenaUrl() {
    const de = new URLSearchParams(location.search).get('de');
    if (de) return 'arena.html?de=' + encodeURIComponent(de);
    const v = (id) => (document.getElementById(id)?.value || '');
    const p = new URLSearchParams();
    if (v('categorySelect')) p.set('cat', v('categorySelect'));
    if (v('levelSelect')) p.set('lvl', v('levelSelect'));
    const mt = v('minitestSelect');
    if (mt) p.set('mt', MIX.test(mt) ? '__ALL__' : mt);
    const q = p.toString();
    return 'arena.html' + (q ? '?' + q : '');
  }
  function mount() {
    const more = document.getElementById('lobbyMoreBtn');
    if (!more || document.getElementById('arenaBtn')) return;
    const a = document.createElement('a');
    a.id = 'arenaBtn';
    a.className = 'btn-secondary arena-open';
    a.href = 'arena.html';
    a.innerHTML = '<span class="ls-t"><b>Đấu trường</b><small>Luyện bài đang chọn</small></span>';
    a.title = 'Chơi bài đang chọn theo kiểu game: Tốc độ, Săn vàng, Đua về đích, sưu tập Linh vật';
    // Cập nhật href ngay lúc bấm/trỏ chuột → luôn đúng bài đang chọn (mở tab mới bằng chuột giữa cũng đúng).
    const sync = () => { a.href = arenaUrl(); };
    ['pointerdown', 'focus', 'mouseenter'].forEach((ev) => a.addEventListener(ev, sync));
    a.addEventListener('click', sync);
    more.before(a);
    // Dòng nhỏ: tên ngắn của bài đang chọn ("Luyện Bài 18") để em biết sẽ chơi bài nào
    const ten = () => {
      const s = document.getElementById('minitestSelect'), o = s && s.selectedOptions && s.selectedOptions[0];
      const m = o && !MIX.test(s.value) && /^\s*((?:Bài|Đề|Chủ đề|Ôn tập)\s*[\w-]{1,6})\b/u.exec(o.textContent || '');
      a.querySelector('small').textContent = m ? 'Luyện ' + m[1] : 'Luyện bài đang chọn';
    };
    ['categorySelect', 'levelSelect', 'minitestSelect'].forEach((id) => document.getElementById(id)?.addEventListener('change', () => setTimeout(ten, 0)));
    const mt = document.getElementById('minitestSelect');
    if (mt) new MutationObserver(() => setTimeout(ten, 0)).observe(mt, { childList: true }); // đổi thẻ Bài học / Ôn tập… → danh sách đổ lại
    ten();
    // season-core.js nạp defer SAU file này: chờ DOMContentLoaded (mọi file defer đã chạy) để vẽ đúng mùa, buổi
    // (thêm 'load' làm lưới an toàn: san() chỉ vẽ một lần, trang nào không nạp season-core vẫn có dải, cảnh mặc định)
    if (!global.EduSeason && document.readyState !== 'complete') { document.addEventListener('DOMContentLoaded', san, { once: true }); global.addEventListener('load', san, { once: true }); }
    else san();
  }

  // ── Dải Sân trường: cùng nhân vật, cùng nhiệm vụ với Đấu trường ──
  const nickKey = (n) => String(n || '').trim().toLowerCase() || 'khach';
  const homNay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function hoSo() {
    try {
      const s = JSON.parse(localStorage.getItem('eduquiz_arena_v1') || '{}'), ten = String(s.last || '').trim();
      return { ten, p: (s.players && s.players[nickKey(ten)]) || {} };
    } catch (e) { return { ten: '', p: {} }; }
  }
  // ── Khung tranh nhỏ của sân (12/12/2026): mặt tiền dãy lớp, 4 biển phòng đúng màu như trong Đấu trường
  //    (css/arena-san, js/arena/arena-san-art.js PHONG), trời theo buổi và thời tiết, cây theo mùa (EduSeason).
  //    Phòng cần đến có mũi tên vàng, em đứng trước cửa phòng đó. Mảng phẳng, viền mảnh, không gradient, không chạy mãi.
  const PH = { lop: [38, '#c8402f'], tin: [76, '#2f7fc4'], tv: [134, '#3f9a62'], tt: [172, '#8a4f9e'], bt: [104, '#7a4e36'] };
  const LA = { xuan: '#6fae55', he: '#d8402f', thu: '#d1a93a', dong: '#c4572f' };

  // ── Trang trí theo sự kiện trong năm (16/12/2026, EduSeason.lich): băng rôn, cờ dây, đèn, hoa, tuyết...
  //    Mảng phẳng, viền mảnh, đứng yên (không chạy mãi). Trả { troi: vẽ trước dãy lớp (trăng, pháo hoa, diều), truoc: vẽ trước mặt }.
  const BANG = {
    tetduong: (y) => `CHÀO NĂM ${y}`, tet: () => 'CHÚC MỪNG NĂM MỚI', phunu: () => 'MỪNG NGÀY 8/3', doan: () => 'MỪNG NGÀY 26/3',
    thongnhat: () => 'MỪNG NGÀY 30/4', bacho: () => 'MỪNG SINH NHẬT BÁC', thieunhi: () => 'VUI TẾT THIẾU NHI', quockhanh: () => 'MỪNG QUỐC KHÁNH 2/9',
    khaigiang: () => 'CHÀO NĂM HỌC MỚI', trungthu: () => 'VUI TẾT TRUNG THU', phunuvn: () => 'MỪNG NGÀY 20/10', nhagiao: () => 'TRI ÂN THẦY CÔ',
    giangsinh: () => 'GIÁNG SINH AN LÀNH',
  };
  const VIEN = ' stroke="#4a3a30" stroke-width=".6"';
  const sao5 = (cx, cy, r, f, st) => {
    const p = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r; p.push((cx + k * Math.cos(a)).toFixed(2) + ' ' + (cy + k * Math.sin(a)).toFixed(2)); }
    return `<path d="M${p.join('L')}z" fill="${f}"${st ? VIEN : ''}/>`;
  };
  const phao = (cx, cy, r, mau) => Array.from({ length: 8 }, (_, i) => {
    const a = i * Math.PI / 4, x1 = cx + 1.4 * Math.cos(a), y1 = cy + 1.4 * Math.sin(a), x2 = cx + r * Math.cos(a), y2 = cy + r * Math.sin(a);
    return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${mau}" stroke-width=".8" stroke-linecap="round"/>`;
  }).join('') + `<circle cx="${cx}" cy="${cy}" r=".9" fill="${mau}"/>`;
  const coDay = (mau) => { let v = '<path d="M16 19.4Q106 23 196 19.4" stroke="#6b5a4a" stroke-width=".35"/>'; for (let x = 18, i = 0; x < 194; x += 8, i++) v += `<path d="M${x} ${19.6 + Math.sin(x / 57) * .8}h5l-2.5 4.2z" fill="${mau[i % mau.length]}"/>`; return v; };
  const denDay = (dem) => { let v = '<path d="M16 19.4Q106 22 196 19.4" stroke="#3d4a3a" stroke-width=".35"/>'; const m = ['#ff5a4e', '#ffd23f', '#52c27a', '#5aa9ea']; for (let x = 20, i = 0; x < 194; x += 7, i++) v += `<circle cx="${x}" cy="${20.4}" r="${dem ? 1.05 : .85}" fill="${m[i % 4]}"/>`; return v; };
  const bongBay = (x, y) => [['#e8453c', 0, 0], ['#ffd23f', 5, -3], ['#4aa3e0', 9, 1], ['#55b56f', 4, 4]].map(([f, dx, dy]) =>
    `<path d="M${x + dx} ${y + dy + 3.4}Q${x + 6} ${y + 14} ${x + 5} ${y + 22}" stroke="#6b5a4a" stroke-width=".3"/><ellipse cx="${x + dx}" cy="${y + dy}" rx="2.6" ry="3.2" fill="${f}"${VIEN}/>`).join('');
  const chauHoa = (x, mau) => `<path d="M${x - 3} 66h6l-1 5h-4z" fill="#a0583a"${VIEN}/><path d="M${x} 66v-3" stroke="#3f8a4a" stroke-width=".7"/>`
    + [[-2, 62.6], [2, 62.6], [0, 61], [0, 63.6]].map(([dx, y]) => `<circle cx="${x + dx}" cy="${y}" r="1.5" fill="${mau}"/>`).join('') + `<circle cx="${x}" cy="62.5" r=".8" fill="#ffd23f"/>`;
  const tuyet = () => [[6, 4], [28, 9], [47, 3], [66, 8], [88, 2], [110, 7], [134, 3], [152, 9], [171, 4], [192, 8], [12, 58], [40, 70], [72, 62], [102, 72], [140, 66], [162, 73], [196, 60], [24, 33], [58, 27], [150, 30], [188, 40]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? .6 : .9}" fill="#fff" opacity=".9"/>`).join('');

  function trangTri(sk, c, nam) {
    const dem = c.buoi === 'toi';
    let troi = '', truoc = '';
    if (!sk) return { troi, truoc };
    if (sk === 'trungthu' && (dem || c.buoi === 'chieu')) troi += `<circle cx="165" cy="8" r="6" fill="${dem ? '#ffe08a' : '#fff3c8'}"/>`; // trăng rằm: chiều tối mới lên
    if ((sk === 'tetduong' || sk === 'tet') && (dem || sk === 'tetduong')) troi += phao(34, 6, 4.5, '#ffd23f') + phao(152, 5, 4, '#ff6b5e') + phao(186, 8, 3.2, '#7fd1ff');
    if (sk === 'he') troi += `<path d="M150 3l4 4-4 4-4-4z" fill="#ff8a3d"${VIEN}/><path d="M150 11q-2 4 1 7t0 7" stroke="#6b5a4a" stroke-width=".35"/>`;
    // dây trang trí dọc mép mái
    if (sk === 'giangsinh') truoc += `<path d="M18 12h176l.8 1.4H17.2z" fill="#fff"/>` + denDay(dem);
    else if (/^(quockhanh|thongnhat|bacho|doan)$/.test(sk)) truoc += coDay(['#da251d', '#ffd23f']);
    else if (/^(khaigiang|thieunhi|tetduong)$/.test(sk)) truoc += coDay(['#e8453c', '#ffd23f', '#4aa3e0', '#55b56f']);
    // băng rôn giữa tầng trên
    const chu = BANG[sk] && BANG[sk](nam);
    // biển dựng trên nóc mái (2 chân) — không bao giờ trùng mũi tên vàng chỉ phòng cần đến ở tầng dưới
    if (chu) troi += `<path d="M76 10v3M124 10v3" stroke="#6b4a3c" stroke-width="1"/><rect x="64" y="1.6" width="72" height="8.6" rx="1" fill="#c8302a"${VIEN}/><text x="100" y="7.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="4.3" font-weight="700" fill="#ffd23f">${chu}</text>`;
    if (sk === 'tet') truoc += [26, 57, 115, 153, 190].map((x) => `<path d="M${x} 19.4v2" stroke="#6b5a4a" stroke-width=".35"/><ellipse cx="${x}" cy="24.4" rx="2.3" ry="2.8" fill="#e0302a"${VIEN}/><path d="M${x - 1.3} 21.5h2.6M${x - 1.3} 27.3h2.6" stroke="#ffd23f" stroke-width=".7"/><path d="M${x} 27.4v2.4" stroke="#ffd23f" stroke-width=".5"/>`).join('');
    if (sk === 'trungthu') truoc += [[26, 25, '#e8453c'], [115, 25, '#ffd23f'], [153, 25, '#e8453c']].map(([x, y, f]) => `<path d="M${x} 19.4v2" stroke="#6b5a4a" stroke-width=".35"/>` + sao5(x, y, 3.4, f, 1)).join('')
      + `<path d="M24 60l6-9" stroke="#7a4e36" stroke-width=".6"/>` + sao5(30, 50, 3, '#ffd23f', 1);
    if (sk === 'giangsinh') {
      truoc += `<path d="M16 48l-7 9h4l-6 8h5l-7 9h22l-7-9h5l-6-8h4z" fill="#2f7a4a"${VIEN}/><path d="M14.5 74h3v2h-3z" fill="#6b4a3c"/>`
        + [[13, 60, '#e8453c'], [19, 66, '#ffd23f'], [11, 70, '#5aa9ea'], [21, 71, '#e8453c'], [16, 56, '#ffd23f']].map(([x, y, f]) => `<circle cx="${x}" cy="${y}" r=".9" fill="${f}"/>`).join('')
        + sao5(16, 47.5, 2.4, '#ffd23f', 1) + `<path d="M26 70h5v5h-5z" fill="#e8453c"${VIEN}/><path d="M28.5 70v5" stroke="#ffd23f" stroke-width=".6"/>`
        + tuyet();
    }
    if (/^(thieunhi|khaigiang)$/.test(sk)) truoc += bongBay(8, 32);
    if (/^(phunu|phunuvn|nhagiao)$/.test(sk)) truoc += chauHoa(20, '#e85b8a') + chauHoa(72, '#f08a3c') + chauHoa(128, '#e8453c') + chauHoa(172, '#e85b8a');
    return { troi, truoc };
  }

  /** Icon phẳng 24×24 cho thẻ sự kiện (bộ Font Awesome rút gọn không có cây thông, bóng bay, đèn lồng). */
  function iconSk(id) {
    const st = ' stroke="#3b2f28" stroke-width="1"';
    if (id === 'giangsinh') return `<path d="M12 3l-6 8h3l-5 6h4l-4 5h16l-4-5h4l-5-6h3z" fill="#2f8a52"${st}/><rect x="10.5" y="22" width="3" height="2" fill="#6b4a3c"/><circle cx="10" cy="15" r="1" fill="#ffd23f"/><circle cx="14" cy="18" r="1" fill="#e8453c"/>`;
    if (id === 'tet' || id === 'tetduong') return `<path d="M12 2v3" stroke="#6b4a3c" stroke-width="1.2"/><ellipse cx="12" cy="12" rx="6.5" ry="7.5" fill="#e0302a"${st}/><path d="M7.5 5.5h9M7.5 18.5h9" stroke="#ffd23f" stroke-width="1.6"/><path d="M12 19.5v4" stroke="#ffd23f" stroke-width="1.2"/>`;
    if (id === 'trungthu') return sao5(12, 12.5, 10, '#ffd23f', 0).replace('/>', `${st}/>`) + '<circle cx="12" cy="13" r="2" fill="#e8453c"/>';
    if (/^(quockhanh|thongnhat|bacho|doan)$/.test(id)) return `<path d="M5 2v21" stroke="#7d8a94" stroke-width="1.6"/><path d="M6 3h14v11H6z" fill="#da251d"${st}/>` + sao5(13, 8.6, 3.6, '#ffd23f', 0);
    if (/^(phunu|phunuvn|nhagiao)$/.test(id)) return [[12, 6.5], [7.5, 10.5], [16.5, 10.5], [9.5, 15], [14.5, 15]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#ef6f9a"${st}/>`).join('') + '<circle cx="12" cy="11" r="2.6" fill="#ffd23f"/><path d="M12 17v6" stroke="#3f8a4a" stroke-width="1.6"/>';
    if (id === 'he') return `<circle cx="12" cy="12" r="5" fill="#ffc83d"${st}/>` + Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<path d="M${(12 + 7.5 * Math.cos(a)).toFixed(1)} ${(12 + 7.5 * Math.sin(a)).toFixed(1)}L${(12 + 10 * Math.cos(a)).toFixed(1)} ${(12 + 10 * Math.sin(a)).toFixed(1)}" stroke="#f0a020" stroke-width="1.6" stroke-linecap="round"/>`; }).join('');
    return `<ellipse cx="9" cy="9" rx="5" ry="6" fill="#e8453c"${st}/><ellipse cx="15.5" cy="11" rx="5" ry="6" fill="#4aa3e0"${st}/><path d="M9 15l2 8M15.5 17l-3 6" stroke="#6b5a4a" stroke-width=".9"/>`;
  }
  // Nền trang (css/lobby-soft.css #lobby[data-sk-nen]): họa tiết thưa, rất nhạt
  const NEN = { giangsinh: 'tuyet', tet: 'hoa', trungthu: 'sao', tetduong: 'sao', quockhanh: 'sao', thongnhat: 'sao', bacho: 'sao', doan: 'sao',
    thieunhi: 'bong', khaigiang: 'bong', he: 'bong', phunu: 'tim', phunuvn: 'tim', nhagiao: 'tim' };

  /** Thẻ sự kiện ở dải Sân trường: đang vào dịp → "Đang diễn ra"/"Sắp tới · còn N ngày"; ngoài dịp → sự kiện kế tiếp + đếm ngược. */
  function theSuKien(L) {
    const s = L && (L.nay || L.toi);
    if (!s) return '';
    const con = s.con;
    const nhan = con === 0 ? 'Hôm nay' : con > 0 ? (L.nay ? 'Sắp tới' : 'Sự kiện tiếp theo') : 'Đang diễn ra';
    const dem = con === 0 ? '<span class="ls-sk-dem is-nay"><b>Hôm nay</b></span>'
      : con > 0 ? `<span class="ls-sk-dem"><small>còn</small> <b>${con}</b> <small>ngày</small></span>` : '';
    const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    return `<span class="ls-sk" data-sk="${esc(s.id)}"><span class="ls-sk-ico"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${iconSk(s.id)}</svg></span>`
      + `<span class="ls-sk-chu"><small>${nhan}</small> <b>${esc(s.ten)}</b></span> ${dem}</span>`; // lời nhắc chỉ còn ở tên nút (đọc màn hình / rê chuột)
  }

  // ── Hạt rơi (16/12/2026): tuyết Giáng sinh, cánh đào Tết, lá thu, cánh phượng hè, giấy màu ngày vui, mưa trong tranh.
  //    2 lớp: trong tranh Sân trường + sau nền trang (nằm dưới các khung, không che chữ, không bắt chuột).
  //    Mỗi hạt = 3 lớp lồng nhau, mỗi lớp 1 chuyển động (rơi · lắc ngang · lật xoay 3D) → rơi tự nhiên như thật.
  //    Chỉ transform, ít phần tử; chạy ~90 giây rồi mờ dần dừng, em rê chuột / chạm / gõ phím thì rơi tiếp (máy phòng tin yếu
  //    không phải chạy mãi khi để yên). Tắt hẳn khi máy bật "giảm chuyển động" (css/lobby-soft.css § Hạt rơi).
  const ROI = {
    tuyet: { mau: ['#ffffff'], s: [2, 5.5], h: 1, br: '50%', t: [8, 15], w: [5, 16], xoay: 0 },
    dao: { mau: ['#f7b3c8', '#f29bb8', '#fbd0dd', '#ee86a8'], s: [5, 8], h: .72, br: '80% 0 80% 0', t: [9, 15], w: [14, 34], xoay: 1 },
    la: { mau: ['#d9822b', '#c95a2a', '#e3b13a', '#b5651d'], s: [8, 12], h: .58, br: '0 80% 0 80%', t: [10, 16], w: [22, 44], xoay: 1 },
    phuong: { mau: ['#e0402f', '#f05a3c', '#d1342b'], s: [5, 7.5], h: .75, br: '80% 0 80% 0', t: [9, 14], w: [12, 28], xoay: 1 },
    canh: { mau: ['#f06a95', '#e8453c', '#f7a1bd', '#ffd23f'], s: [5, 7.5], h: .72, br: '80% 0 80% 0', t: [9, 14], w: [12, 28], xoay: 1 },
    giay: { mau: ['#e8453c', '#ffd23f', '#4aa3e0', '#55b56f', '#f06a95'], s: [5, 8], h: .45, br: '1px', t: [6, 11], w: [8, 22], xoay: 1 },
    co: { mau: ['#da251d', '#ffd23f'], s: [5, 8], h: .45, br: '1px', t: [6, 11], w: [8, 22], xoay: 1 },
    mua: { mau: ['#dfeaf2'], s: [1, 1.4], h: 11, br: '1px', t: [.6, 1], w: [0, 0], xoay: 0 },
  };
  const SK_ROI = { giangsinh: 'tuyet', tet: 'dao', trungthu: 'la', phunu: 'canh', phunuvn: 'canh', nhagiao: 'canh', thieunhi: 'giay', khaigiang: 'giay',
    tetduong: 'giay', he: 'phuong', quockhanh: 'co', thongnhat: 'co', bacho: 'co', doan: 'co' };
  /** Kiểu hạt cho tranh (có mưa) và cho nền trang (không mưa: mưa phủ cả trang thì rối mắt). Ngoài dịp: mùa thu lá rơi. */
  function kieuRoi(sk, c) {
    const nen = SK_ROI[sk] || (c && c.mua === 'thu' ? 'la' : '');
    const tranh = SK_ROI[sk] || (c && /mua|phun/.test(c.troi) ? 'mua' : nen);
    return { tranh, nen };
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function lopRoi(kieu, n, to, cls) {
    const k = ROI[kieu];
    if (!k) return '';
    let v = '';
    for (let i = 0; i < n; i++) {
      const s = rnd(k.s[0], k.s[1]) * to, t = rnd(k.t[0], k.t[1]);
      const st = [`--x:${((i + Math.random()) * 100 / n).toFixed(1)}%`, `--t:${t.toFixed(2)}s`, `--d:${(-Math.random() * t).toFixed(2)}s`,
        `--l:${rnd(2.2, 4).toFixed(2)}s`, `--w:${(rnd(k.w[0], k.w[1]) * to).toFixed(1)}px`, `--s:${s.toFixed(1)}px`, `--h:${(s * k.h).toFixed(1)}px`,
        `--c:${k.mau[i % k.mau.length]}`, `--o:${rnd(.65, 1).toFixed(2)}`, `--br:${k.br}`,
        k.xoay ? `--q:${rnd(2.5, 5).toFixed(2)}s;--ax:${rnd(.2, 1).toFixed(2)};--ay:${rnd(0, .8).toFixed(2)}` : ''].filter(Boolean).join(';');
      v += `<i style="${st}"><b></b></i>`;
    }
    return `<span class="roi-lop ${cls} roi-${kieu}" aria-hidden="true">${v}</span>`;
  }
  function batRoi(sk, c) {
    const k = kieuRoi(sk, c), canh = document.querySelector('#lobbySan .ls-canh'), lobby = document.getElementById('lobby');
    if (canh && k.tranh) canh.insertAdjacentHTML('beforeend', lopRoi(k.tranh, k.tranh === 'mua' ? 34 : 16, 1, 'roi-tranh'));
    if (lobby && k.nen && !lobby.querySelector(':scope > .roi-nen')) lobby.insertAdjacentHTML('afterbegin', lopRoi(k.nen, 26, 1.5, 'roi-nen'));
    const lops = () => document.querySelectorAll('.roi-lop');
    if (!lops().length) return;
    let hen = 0;
    const chay = () => {
      lops().forEach((l) => l.classList.add('is-chay'));
      clearTimeout(hen);
      hen = setTimeout(() => lops().forEach((l) => l.classList.remove('is-chay')), 90 * 1000);
    };
    let cho = 0; // gộp các lần rê chuột liên tục: tối đa 1 lần/giây
    const danhThuc = () => { if (cho) return; cho = setTimeout(() => { cho = 0; }, 1000); chay(); };
    ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => document.addEventListener(ev, danhThuc, { passive: true }));
    chay();
  }

  /** Màu trời của cảnh (dùng cả cho phần trời kéo dài phía trên tranh khi khung cao hơn tỉ lệ tranh). */
  function mauTroi(c) {
    const dem = c.buoi === 'toi', xam = /mua|phun/.test(c.troi), may = c.troi === 'may';
    return dem ? (xam ? '#1c2738' : '#22324f') : xam ? '#b4c4cc' : may ? '#c3d6de' : c.buoi === 'chieu' ? '#b9e0ea' : c.buoi === 'trua' ? '#9fd9ee' : '#a6e3ec';
  }
  /** Trời phía trên tranh = màu trời đã phủ lớp đêm (18% #0d1a33) → nối liền, không thấy đường ghép. */
  function troiNoi(c) {
    const h = mauTroi(c);
    if (c.buoi !== 'toi') return h;
    const a = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), b = [0x0d, 0x1a, 0x33];
    return '#' + a.map((v, i) => Math.round(v * .82 + b[i] * .18).toString(16).padStart(2, '0')).join('');
  }

  function canhNho(c, dich, sk, nam) {
    c = c || { mua: 'he', buoi: 'sang', troi: 'nang', dip: '' };
    const tt = trangTri(sk, c, nam);
    const dem = c.buoi === 'toi', xam = /mua|phun/.test(c.troi), may = c.troi === 'may';
    const R = (x, y, w, h, f, st) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${st ? ' stroke="#4a3a30" stroke-width=".8"' : ''}/>`;
    const troi = mauTroi(c);
    let v = R(0, 0, 200, 76, troi);
    if (dem) v += [[30, 6], [62, 10], [120, 5], [150, 9], [186, 4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#f4ead2"/>`).join('');
    if (!xam && !may) {
      const [sx, sy] = dem ? [178, 8] : c.buoi === 'sang' ? [24, 8] : c.buoi === 'trua' ? [150, 6] : [182, 9];
      v += dem ? `<circle cx="${sx}" cy="${sy}" r="4.2" fill="#f4ead2"/><circle cx="${sx + 2}" cy="${sy - 1.2}" r="3.6" fill="${troi}"/>`
        : `<circle cx="${sx}" cy="${sy}" r="4.6" fill="${c.buoi === 'chieu' ? '#f6b04a' : '#ffd23f'}" stroke="#4a3a30" stroke-width=".6"/>`;
    } else {
      const mc = dem ? '#3a4a68' : xam ? '#8fa0aa' : '#e6edf0';
      v += [[40, 7, 1], [130, 5, 1.2]].map(([x, y, k]) => `<path d="M${x} ${y + 4}q-1-4 4-4 2-4 7-3 4-3 8 1 5-1 6 3 4 0 4 3z" transform="scale(${k}) translate(${x * (1 / k - 1)} 0)" fill="${mc}"/>`).join('');
    }
    v += tt.troi;
    // cây phượng bên trái, màu lá theo mùa (Tết: hoa đào hồng)
    const la = sk === 'tet' ? '#f29bb8' : LA[c.mua] || LA.he;
    v += `<path d="M9 52q1-9-1-17l3 0q2 8 1 17z" fill="#6b4a3c"/><path d="M-6 30q-3-8 5-10 2-8 11-7 8-3 12 4 7 1 6 8 2 7-6 8-6 4-14 1-8 3-14-4z" fill="${la}" stroke="#4a3a30" stroke-width=".8"/>`;
    // mái, tường hai tầng, cửa tầng trên
    v += `<path d="M18 12h176l5 7H13z" fill="#c8472f" stroke="#4a3a30" stroke-width=".8"/>` + R(16, 19, 180, 32, '#e6c98c', 1) + R(16, 19, 180, 12, '#cfab69', 1);
    for (let k = 0; k < 9; k++) if (k !== 4) v += R(22 + k * 20, 21.5, 7, 8, dem && k % 3 !== 1 ? '#ffd96b' : '#8e5442');
    // tầng trệt: biển phòng màu, cửa, sảnh giữa
    Object.keys(PH).forEach((id) => {
      if (id === 'bt') return;
      const [x, mau] = PH[id];
      v += R(x - 14, 33, 28, 6, mau, 1) + R(x - 4, 41, 8, 10, '#8e5442', 1) + R(x - 13, 41, 7, 6, dem ? '#ffd96b' : '#eadcc0', 1);
    });
    v += `<path d="M98 51v-9q6-4 12 0v9z" fill="#5b3d33" stroke="#4a3a30" stroke-width=".8"/>`;
    // mặt sân, cột cờ
    v += R(0, 51, 200, 25, dem ? '#7d7466' : '#b9aa95') + `<path d="M0 51.5h200" stroke="#9c8d79" stroke-width=".8"/>`
      + `<path d="M118 70V36" stroke="#a9b4bd" stroke-width="1.2"/><path d="M118.6 36.5h9l-1 5h-8z" fill="#da251d"/>`;
    if (xam) v += `<path d="M30 30l-2 6M70 22l-2 6M110 28l-2 6M150 24l-2 6M180 34l-2 6M50 56l-2 6M160 60l-2 6" stroke="#e9f2f6" stroke-width=".7" opacity=".8"/>`;
    if (dem) v += R(0, 0, 200, 76, '#0d1a33').replace('/>', ' opacity=".18"/>');
    v += tt.truoc; // sau lớp phủ đêm: đèn, băng rôn vẫn sáng rõ buổi tối
    // phòng cần đến: viền vàng quanh biển + mũi tên vàng phía trên
    if (dich && PH[dich]) {
      const x = PH[dich][0], y = dich === 'bt' ? 44 : 33;
      v += (dich === 'bt' ? R(x - 9, 46, 18, 11, '#2f5d46', 1) : `<rect x="${x - 15.5}" y="31.5" width="31" height="9" fill="none" stroke="#ffd23f" stroke-width="1.6"/>`)
        + `<path d="M${x - 4} ${y - 8}h8l-4 5z" fill="#ffd23f" stroke="#4a3a30" stroke-width=".7"/>`;
    }
    return `<svg viewBox="0 0 200 76" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${v}</svg>`;
  }
  function san() {
    const BC = global.EduArenaBanCore, B = global.EduArenaBan, col = document.querySelector('.lobby-col-more');
    if (!BC || !B || !col || document.getElementById('lobbySan')) return;
    const { ten, p } = hoSo(), d = p.daily && p.daily.day === homNay() ? p.daily.correct || 0 : 0;
    const nv = BC.nhiemVu(p, { correct: Math.min(20, d), goal: 20 });
    const S = global.EduSeason, ngay = S && S.ngayTuUrl ? S.ngayTuUrl(location.search) : null;
    const c = S ? S.tuUrl(location.search, ngay || undefined) : null;
    const L = S && S.lich ? S.lich(ngay || undefined) : null;
    // ?canh=giangsinh → xem trước trang trí của sự kiện đó (thẻ cũng hiện sự kiện đó, như đang vào dịp)
    if (L && c && c.sk && S.SU_KIEN[c.sk] && (!L.nay || L.nay.id !== c.sk)) L.nay = Object.assign({ con: null }, S.SU_KIEN[c.sk]);
    const sk = (c && c.sk) || (L && L.nay ? L.nay.id : '');
    const nam = (L && L.nay && L.nay.ngay ? L.nay.ngay : ngay || new Date()).getFullYear();
    const lobby = document.getElementById('lobby');
    if (lobby) { if (NEN[sk]) lobby.dataset.skNen = NEN[sk]; else delete lobby.dataset.skNen; }
    const dich = nv.phong && PH[nv.phong] ? nv.phong : null;
    const a = document.createElement('a');
    a.id = 'lobbySan';
    a.className = 'ls-san';
    a.href = 'arena.html';
    // Em đứng trước cửa phòng cần đến (hết việc thì đứng giữa sân); vị trí theo % chiều ngang khung tranh
    const xEm = dich ? PH[dich][0] + 17 : 92; // đứng cạnh cửa, không che biển phòng và mũi tên
    a.innerHTML = `<span class="ls-canh" aria-hidden="true" style="--troi:${troiNoi(c || { buoi: 'sang', troi: 'nang' })}"><span class="ls-canh-in">${canhNho(c, dich, sk, nam)}<span class="ls-em" style="left:${(xEm / 2).toFixed(1)}%">${B.svg(BC.lookOf(p, ten || 'Em'))}</span></span></span>`
      + `<span class="ls-chu"><b>Sân trường</b></span>${theSuKien(L)}<span class="ls-di">Vào sân</span>`;
    // Việc cần làm chỉ còn ở tên nút (đọc màn hình / rê chuột) — trên trang chỉ có tranh: em đứng trước phòng cần đến
    const skS = L && (L.nay || L.toi);
    const skTxt = skS ? ` · ${skS.ten}${skS.con > 0 ? ` (còn ${skS.con} ngày)` : skS.con === 0 ? ' (hôm nay)' : ''}: ${skS.loi}` : '';
    a.title = (nv.phong ? `Vào Sân trường · Việc của em: ${nv.viec}` : 'Vào Sân trường: Lớp học, Phòng Tin học, Thư viện, Phòng Truyền thống') + skTxt;
    a.setAttribute('aria-label', a.title);
    col.prepend(a);
    batRoi(sk, c);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
  global.EduArenaEntry = { arenaUrl };
})(window);
