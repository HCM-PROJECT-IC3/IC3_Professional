/* ============================================================
   js/kham-pha/kp-canh.js — dựng cảnh 3D của trang Khám phá máy tính (trả chuỗi HTML, không nghe sự kiện):
   góc phòng máy, bàn máy tính có dây cáp, thân máy mở được, laptop tách tầng, bảng trắng vẽ sơ đồ Von Neumann.
   Nạp SAU js/canh3d.js, TRƯỚC js/kham-pha/kp-app.js. Hình tự vẽ bằng khối phẳng và SVG nét thẳng:
   không gradient mượt, không ảnh, không thư viện. Chi tiết nhỏ gom vào một SVG trên một mặt phẳng để ít khối 3D (máy yếu chạy được).
   Nguồn sáng: cửa sổ bên phải phía sau, nên bóng đổ của đồ vật lệch sang trái và về phía người xem.
     EduKhamPhaCanh.dung()      HTML toàn cảnh
     EduKhamPhaCanh.PHIM        các hàng phím: [mã phím (KeyboardEvent.code), chữ in trên phím, bề rộng]
   ============================================================ */
(function (global) {
  'use strict';
  const C3 = global.EduCanh3D;
  if (!C3) return;
  const { mat, hop } = C3;
  const nhan = (x, y, z, chu, g, s) => C3.nhan(x, y, z, chu, g, 0, s || 0.32); // cảnh to, camera xa: nhãn to hơn ở Tham quan phòng
  // Mặt phẳng trong suốt chứa một SVG w × h (không viền)
  const hinh = (x, y, z, w, h, svg, o) => mat(x, y, z, w, h, 'transparent', Object.assign({}, o, { cls: 'kp-trong' + (o && o.cls ? ' ' + o.cls : ''), html: `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${svg}</svg>` }));
  const lap = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

  // ── Bàn phím: hàng phím như bàn phím thật, bề rộng tính theo phím thường = 1 ──
  const chuHang = (s) => [...s].map((c) => ['Key' + c, c, 1]);
  const PHIM = [
    [['Backquote', '`', 1], ...[...'1234567890'].map((c) => ['Digit' + c, c, 1]), ['Minus', '-', 1], ['Equal', '=', 1], ['Backspace', 'Xóa', 2]],
    [['Tab', 'Tab', 1.5], ...chuHang('QWERTYUIOP'), ['BracketLeft', '[', 1], ['BracketRight', ']', 1], ['Backslash', '\\', 1.5]],
    [['CapsLock', 'Caps', 1.75], ...chuHang('ASDFGHJKL'), ['Semicolon', ';', 1], ['Quote', "'", 1], ['Enter', 'Enter', 2.25]],
    [['ShiftLeft', 'Shift', 2.25], ...chuHang('ZXCVBNM'), ['Comma', ',', 1], ['Period', '.', 1], ['Slash', '/', 1], ['ShiftRight', 'Shift', 2.75]],
    [['ControlLeft', 'Ctrl', 1.25], ['MetaLeft', '', 1.25], ['AltLeft', 'Alt', 1.25], ['Space', '', 6.25], ['AltRight', 'Alt', 1.25], ['MetaRight', '', 1.25], ['ContextMenu', '', 1.25], ['ControlRight', 'Ctrl', 1.25]],
  ];
  const banPhim = () => `<div class="kp-phim">${PHIM.map((h) => h.map(([ma, chu, w]) => `<i data-ma="${ma}" style="grid-column:span ${w * 4}"${chu.length > 1 ? ' class="is-dai"' : ''}>${chu === "'" ? '&#39;' : chu}</i>`).join('')).join('')}</div>`;

  // Quạt 7 cánh: phần .kp-canhquat quay (js/kham-pha/kp-song.js điều khiển tốc độ, tắt máy thì quay chậm dần rồi dừng)
  const CANH = 'M0-11C13-17 24-30 17-45C5-49-8-46-13-39C-4-31-3-21 0-11Z';
  const quat = (cls) => `<span class="kp-quat${cls ? ' ' + cls : ''}"><svg class="kp-canhquat" viewBox="-50 -50 100 100" aria-hidden="true"><g fill="#8b95a1">${lap(7, (i) => `<path d="${CANH}" transform="rotate(${(i * 360 / 7).toFixed(1)})"/>`)}</g><circle r="14" fill="#3a3f47"/><circle cy="-8" r="2.4" fill="#c9ced6"/></svg></span>`;

  // ============================================================
  // GÓC PHÒNG MÁY
  // ============================================================
  function phong() {
    const SAN = -720, TUONG = '#e3ecf3';
    let s = hinhTron(-100, 420, -380, 5600, 2280, TUONG) // tường sau
      + hinhTron(-2900, 420, 900, 2530, 2280, '#d6e1ea', { ry: 90 }) + hinhTron(2700, 420, 900, 2530, 2280, '#d6e1ea', { ry: -90 }) // tường hai bên
      + hinhTron(-100, SAN, 900, 5600, 2530, '#b4bec8', { rx: 90 }) // sàn
      + mat(-100, SAN + 50, -368, 5600, 100, '#9aa8b6', { cls: 'kp-trong' }); // chân tường
    // Cửa sổ: khung, kính, cây ngoài sân (ánh sáng của cảnh đến từ đây)
    s += hinh(1010, 720, -340, 620, 620, '<rect width="620" height="620" fill="#ffffff"/><rect x="24" y="24" width="572" height="572" fill="#b9dcf2"/><path d="M24 470H596V596H24Z" fill="#8fbf8a"/><path d="M24 440L150 400L290 452L420 396L596 446V500H24Z" fill="#6fa574"/><rect x="298" y="24" width="24" height="572" fill="#ffffff"/><rect x="24" y="300" width="572" height="16" fill="#ffffff"/><rect x="24" y="24" width="572" height="8" fill="#93b9d1"/><rect x="24" y="316" width="572" height="8" fill="#93b9d1"/><rect width="620" height="620" fill="none" stroke="#9aa8b6" stroke-width="6"/>');
    s += hop(1010, 398, -350, 660, 14, 60, '#ffffff', { gon: 1 }); // bậu cửa
    // Nội quy phòng máy và đồng hồ chạy theo giờ thật của máy
    s += mat(-60, 535, -340, 250, 190, '#ffffff', { k: 2, cls: 'kp-noiquy', html: '<b>Nội quy phòng máy</b><span>1. Rửa tay sạch trước khi vào.</span><span>2. Không mang đồ ăn, nước uống.</span><span>3. Không tự ý rút dây, tháo máy.</span><span>4. Tắt máy trước khi ra về.</span>' })
      + hinh(-330, 558, -340, 130, 130, `<circle cx="65" cy="65" r="61" fill="#ffffff" stroke="#1f2a37" stroke-width="7"/>${lap(12, (i) => `<rect x="${i % 3 ? 64 : 63}" y="13" width="${i % 3 ? 2 : 4}" height="${i % 3 ? 6 : 10}" fill="#1f2a37" transform="rotate(${i * 30} 65 65)"/>`)}<rect class="kp-gio" x="62" y="33" width="6" height="36" fill="#1f2a37"/><rect class="kp-phut" x="63" y="20" width="4" height="49" fill="#1f2a37"/><circle cx="65" cy="65" r="5" fill="#e8590c"/>`, { id: 'dongho' });
    // Ổ cắm điện trên tường
    s += hinh(-60, 120, -340, 90, 60, '<rect x="1" y="1" width="88" height="58" rx="4" fill="#ffffff" stroke="#9aa8b6" stroke-width="2"/><g fill="#1f2a37"><circle cx="24" cy="30" r="4"/><circle cx="38" cy="30" r="4"/><circle cx="56" cy="30" r="4"/><circle cx="70" cy="30" r="4"/></g>');
    return s;
  }
  const hinhTron = (x, y, z, w, h, mau, o) => mat(x, y, z, w, h, mau, Object.assign({ cls: 'kp-trong' }, o));
  const bong = (x, z, w, d, y) => mat(x, y || 0.5, z, w, d, '#b5875a', { rx: 90, cls: 'kp-trong' }); // bóng đổ trên mặt bàn gỗ

  // Chuột: các lát chồng lên nhau, càng cao càng nhỏ, nhìn tròn như chuột thật
  const chuot = (x, z) => [[1, 1], [4, 1], [7, 1], [10, 0.99], [13, 0.97], [16, 0.94], [19, 0.88], [21.5, 0.8], [23.5, 0.68]].map(([y, k], i, a) =>
    mat(x, y, z, 58 * k, 98 * k, i === a.length - 1 ? '#555c67' : i > 4 ? '#4a505a' : '#33383f', { rx: 90, cls: 'kp-chuot', g: i === 2 ? 'vao' : '', html: i === a.length - 1 ? '<i></i><b></b>' : '' })).join('');

  function manHinhHtml() {
    const icon = (mau) => `<i style="background:${mau}"></i>`;
    return `<div class="kp-nen"><div class="kp-icon">${icon('#f2c14e')}${icon('#ffffff')}${icon('#7cc08a')}</div>
      <div class="kp-cs"><b>Bài tập 1 - Soạn thảo<em></em><em></em><em></em></b><div class="kp-menu"><span>Tệp</span><span>Trang đầu</span><span>Chèn</span><span>Bố cục</span></div>
      <p><span class="kp-go"></span><span class="kp-chuA">a</span><i></i></p></div><u><s></s><s></s><s></s><small class="kp-dongho-so"></small></u></div>
      <div class="kp-khoi"><span>Kiểm tra bàn phím, chuột: có</span><span>Kiểm tra RAM: 8 GB</span><span>Tìm ổ lưu trữ: SSD</span><span>Đang nạp hệ điều hành</span></div>`;
  }

  function banMay() {
    const GO = '#cf9f6e';
    let s = hop(-150, -36, 0, 1900, 36, 640, GO, { sau: 1 });
    [[-1060, 280], [760, 280], [-1060, -280], [760, -280]].forEach(([x, z]) => { s += hop(x, -720, z, 46, 684, 46, '#8d97a3'); });
    s += bong(-545, -128, 190, 100) + bong(-528, 178, 452, 120) + bong(-240, 162, 64, 104) + bong(-872, -90, 100, 96) + bong(-192, -90, 100, 96) + bong(282, -30, 440, 210);
    // Dây cáp nằm trên bàn. Hai dây có lớp cam chạy theo khối cam ở chặng phím A (data-day).
    const usb = 'M86 350C90 290 150 262 250 262C420 262 560 300 640 250C680 225 700 210 724 206', hinhDay = 'M724 130C690 60 600 40 470 46C330 52 200 60 130 70';
    s += hinh(-300, 1, -90, 740, 360, `<g fill="none" stroke-width="7"><path d="${usb}" stroke="#23272e" transform="translate(0 4)"/><path d="M372 226C392 190 470 200 540 204C620 208 680 190 724 176" stroke="#23272e"/><path d="${hinhDay}" stroke="#23272e" stroke-width="9"/><path d="M724 100C690 30 560 20 450 8" stroke="#23272e" stroke-width="9"/><path d="${usb}" transform="translate(0 4)" stroke="#e8590c" pathLength="1" data-day="usb"/><path d="${hinhDay}" stroke="#e8590c" stroke-width="9" pathLength="1" data-day="man"/></g>`, { rx: 90 });
    // Màn hình: chân đế, cổ, thân mỏng, mặt kính
    s += hop(-520, 0, -150, 190, 6, 110, '#3a3f47') + hop(-520, 6, -176, 34, 100, 14, '#2b2f36')
      + hop(-520, 92, -160, 548, 328, 16, '#23272e', { g: 'ra', mat: '<i class="kp-den"></i>' })
      + mat(-520, 260, -151.4, 528, 302, '#15181d', { k: 2, g: 'ra', cls: 'kp-man', id: 'manhinh', html: manHinhHtml() });
    // 2 loa
    [-860, -180].forEach((x) => { s += hop(x, 0, -110, 90, 170, 90, '#3a3f47', { g: 'ra', mat: '<i class="kp-loa"></i><i class="kp-loa is-to"></i>' }); });
    // Bàn phím (nghiêng nhẹ nhờ mép sau dày hơn), chuột
    s += hop(-520, 0, 150, 440, 14, 152, '#2b2f36', { g: 'vao' })
      + mat(-520, 14.6, 150, 432, 144, '#1f2329', { rx: 90, k: 2, g: 'vao', cls: 'kp-banphim', html: banPhim() })
      + chuot(-230, 150);
    return s;
  }

  // ============================================================
  // THÂN MÁY
  // ============================================================
  const tang = (id, html) => `<span class="c3-o" data-id="${id}">${html}</span>`; // một tầng: các khối bên trong đi theo nhau

  // Bo mạch in: đường mạch mảnh, chip dán, tụ, chữ in trên bo (một SVG, gốc ở góc trên trái của bo: x = X - 100, y = 440 - Y)
  function matBo() {
    const tu = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#c9ced6" stroke="#1f2a37" stroke-width="1.5"/><path d="M${x - 5.5} ${y - 2}A6 6 0 0 1 ${x + 5.5} ${y - 2}Z" fill="#1f2a37"/>`;
    const chip = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#1b1e23"/><circle cx="${x + 4}" cy="${y + 4}" r="1.2" fill="#9aa3ad"/>`;
    return `<rect width="340" height="320" fill="#2a6149"/>
      <g fill="none" stroke="#3b7c60" stroke-width="1.4">${lap(7, (i) => `<path d="M${186 + i * 4} 60V${70 + i * 3}L${214 + i * 2} ${98 + i * 4}V${140 + i * 2}"/>`)}${lap(9, (i) => `<path d="M${262 + i * 5} ${150}V${206 + i * 3}L${250 + i * 5} ${226 + i * 3}V268"/>`)}${lap(6, (i) => `<path d="M20 ${196 + i * 5}H${60 + i * 6}L${80 + i * 6} ${216 + i * 5}H168"/>`)}${lap(5, (i) => `<path d="M40 ${288 + i * 5}H${150 - i * 6}L${162 - i * 6} ${276 + i * 5}H206"/>`)}</g>
      ${[[36, 146], [52, 146], [68, 146], [300, 250], [316, 250], [28, 262], [44, 262], [284, 24], [268, 24]].map((p) => tu(p[0], p[1])).join('')}
      ${chip(60, 226, 22, 16)}${chip(24, 292, 24, 18)}${chip(96, 296, 14, 10)}${chip(286, 168, 14, 22)}
      <g fill="#b98a5a">${[[200, 250], [208, 250], [216, 250], [200, 258], [60, 178], [60, 184], [274, 130], [274, 136], [92, 214], [100, 214], [304, 280], [304, 286]].map(([x, y]) => `<rect x="${x}" y="${y}" width="5" height="3"/>`).join('')}</g>
      <g fill="#dfe9e3" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="7"><text x="214" y="12">DDR4 DIMM</text><text x="20" y="242">PCIEX16</text><text x="20" y="276">PCIEX1</text><text x="136" y="190">M2_1</text><text x="262" y="236">CMOS</text><text x="306" y="214">SATA</text></g>`;
  }
  const thanhRam = `<svg viewBox="0 0 34 130" aria-hidden="true"><rect width="34" height="130" fill="#1d6b3a"/><rect x="27" width="7" height="130" fill="#d9b44a"/><g fill="#1d6b3a">${lap(31, (i) => `<rect x="27" y="${3 + i * 4.1}" width="7" height="1.1"/>`)}<rect x="27" y="72" width="7" height="5"/></g><g class="kp-chipram">${lap(8, (i) => `<rect x="5" y="${5 + i * 15.4}" width="17" height="12"/>`)}</g></svg>`;
  // Ổ HDD mở nắp: đĩa từ, trục, tay đọc
  const ruotHdd = '<rect width="120" height="100" fill="#8f98a3"/><rect x="5" y="5" width="110" height="90" fill="#5d6570"/><g class="kp-dia"><circle cx="50" cy="50" r="41" fill="#d5dae0"/><circle cx="50" cy="50" r="33" fill="none" stroke="#b6bec8" stroke-width="1.5"/><circle cx="50" cy="50" r="24" fill="none" stroke="#b6bec8" stroke-width="1.5"/><path d="M50 50L79 21A41 41 0 0 1 91 50Z" fill="#eef1f4"/><circle cx="50" cy="50" r="11" fill="#9aa3ad"/><g fill="#5d6570"><circle cx="50" cy="43" r="1.8"/><circle cx="56" cy="53" r="1.8"/><circle cx="44" cy="53" r="1.8"/></g></g><g class="kp-taydoc"><path d="M103 88L62 55L58 60L97 96Z" fill="#eef1f4" stroke="#1f2a37" stroke-width="1.2"/><rect x="55" y="53" width="8" height="8" fill="#e8590c"/><circle cx="100" cy="91" r="8" fill="#3a3f47"/></g>';

  function thanMay() {
    let s = '', ruot = ''; // ruot: mọi thứ nằm trong thân máy, chỉ vẽ khi nắp đã hé (K.thayRuot)
    // Tầng 1: vỏ (khay sau, nóc, đáy, mặt trước, mặt sau có cổng), bộ nguồn, ổ HDD
    s += mat(300, 230, -150, 440, 460, '#3f4753', { g: 'than' });
    ruot += hinh(300, 230, -149.5, 440, 460, '<g fill="#2b3139"><rect x="394" y="28" width="22" height="70" rx="8"/><rect x="394" y="122" width="22" height="90" rx="8"/><rect x="394" y="300" width="22" height="50" rx="8"/></g><g fill="none" stroke="#333a45" stroke-width="3"><path d="M8 8H432V452H8Z"/></g>');
    s += mat(300, 460, -50, 440, 200, '#59626f', { rx: 90, g: 'than' }) + mat(300, 0.6, -50, 440, 200, '#2b2f36', { rx: 90 })
      + mat(300, 459.4, -50, 440, 200, '#2b2f36', { rx: -90 })
      + hinh(480, 460.6, -50, 50, 150, '<g fill="#1b1e23"><rect x="8" y="44" width="10" height="24"/><rect x="8" y="78" width="10" height="24"/></g><circle cx="13" cy="122" r="5" fill="#1b1e23"/><circle class="kp-nutnguon" cx="32" cy="22" r="10"/>', { rx: 90 })
      + mat(520, 230, -50, 200, 460, '#2b2f36', { ry: 90, g: 'than' }) + mat(519.4, 230, -50, 200, 460, '#23272e', { ry: -90 })
      + mat(79.4, 230, -50, 200, 460, '#23272e', { ry: 90 });
    // Mặt sau thân máy: cụm cổng của bo mạch chủ, quạt hút, khe card, ổ cắm nguồn (200 × 460, nhìn từ phía sau)
    const khe = lap(4, (i) => `<rect x="14" y="${206 + i * 24}" width="112" height="15" fill="#59626f" stroke="#1b1e23" stroke-width="2"/>`);
    s += mat(80, 230, -50, 200, 460, '#4b5563', { ry: -90, g: 'than', cls: 'kp-matsau', html: `<svg viewBox="0 0 200 460" aria-hidden="true"><rect x="10" y="30" width="62" height="150" fill="#aeb6c0" stroke="#1b1e23" stroke-width="2"/>
      <g fill="#1b1e23"><rect x="18" y="38" width="20" height="18"/><rect x="18" y="64" width="22" height="9"/><rect x="18" y="77" width="22" height="9"/><rect x="18" y="120" width="30" height="10"/></g><g fill="#2f7fc4"><rect x="18" y="94" width="22" height="8"/><rect x="18" y="106" width="22" height="8"/></g><g stroke="#1b1e23" stroke-width="2"><circle cx="24" cy="144" r="5" fill="#7cc08a"/><circle cx="40" cy="144" r="5" fill="#6fb3e0"/><circle cx="56" cy="144" r="5" fill="#e8899a"/></g>
      <circle cx="134" cy="92" r="52" fill="#1b1e23"/><g fill="none" stroke="#8b95a1" stroke-width="3"><circle cx="134" cy="92" r="50"/><circle cx="134" cy="92" r="36"/><circle cx="134" cy="92" r="22"/><path d="M134 42V142M84 92H184"/></g>
      ${khe}<rect x="22" y="232" width="26" height="9" fill="#1b1e23"/><rect x="56" y="232" width="26" height="9" fill="#1b1e23"/>
      <rect x="14" y="356" width="130" height="90" fill="#23272e" stroke="#1b1e23" stroke-width="2"/><rect x="26" y="378" width="44" height="32" fill="#59626f"/><g fill="#1b1e23"><rect x="32" y="386" width="5" height="12"/><rect x="45" y="386" width="5" height="12"/><rect x="58" y="386" width="5" height="12"/></g><rect x="88" y="380" width="16" height="28" fill="#c8402f"/></svg>` });
    // Cáp cắm vào mặt sau: dựng đứng từ mặt bàn lên cổng
    s += hinh(42, 205, -40, 76, 410, '<path d="M20 408C60 400 6 70 74 60" fill="none" stroke="#23272e" stroke-width="7"/><path d="M20 408C60 400 6 70 74 60" fill="none" stroke="#e8590c" stroke-width="7" pathLength="1" data-day="usb2"/><rect x="60" y="52" width="16" height="16" fill="#c9ced6"/>')
      + hinh(42, 120, -110, 76, 240, '<path d="M0 238C50 236 10 30 74 26" fill="none" stroke="#23272e" stroke-width="9"/><rect x="58" y="16" width="18" height="20" fill="#23272e"/>');
    [110, 490].forEach((x) => { [-130, 30].forEach((z) => { s += hop(x, -8, z, 30, 8, 30, '#1b1e23', { gon: 1 }); }); }); // chân đế cao su
    ruot += mat(82, 365, -50, 112, 112, '#2b2f36', { ry: 90, html: quat() }); // quạt hút gắn mặt sau
    // Bộ nguồn và bó dây: mỗi dây một màu như máy thật
    ruot += hop(190, 0, -80, 200, 100, 130, '#2b2f36', { g: 'nguon', mat: '<small class="kp-psu">Vào: 220 V xoay chiều<br>Ra: 12 V, 5 V, 3,3 V một chiều<br>Công suất 450 W</small>' })
      + mat(190, 100.6, -80, 150, 110, '#23272e', { rx: 90, g: 'nguon', cls: 'kp-luoi', html: quat('is-luoi') });
    const day24 = ['#e0a92e', '#1b1e23', '#c8402f', '#1b1e23', '#e08a2c', '#1b1e23'].map((m, i) => `<path d="M0 ${258 + i * 5}H${100 + i * 5}C${138 + i * 5} ${258 + i * 5} ${146 + i * 5} 240 ${146 + i * 5} 214V${64 + i * 5}C${146 + i * 5} ${44 + i * 7} ${150 + i * 2} ${34 + i * 8} 136 ${30 + i * 8}" stroke="${m}"/>`).join('');
    ruot += hinh(375, 200, -118, 180, 290, `<g fill="none" stroke-width="4">${day24}</g>`);
    ruot += hop(430, 10, -80, 120, 28, 100, '#8f98a3', { id: 'hdd', g: 'luu' })
      + mat(430, 38.5, -80, 120, 100, 'transparent', { rx: 90, id: 'hdd', cls: 'kp-trong kp-hdd', html: `<svg viewBox="0 0 120 100" aria-hidden="true">${ruotHdd}</svg>` })
      + tang('hdd', hop(430, 38.8, -80, 120, 4, 100, '#aab2bc', { id: 'hddnap' })
        + mat(430, 43.2, -80, 108, 88, '#aab2bc', { rx: 90, k: 2, id: 'hddnap', cls: 'kp-hddnhan', html: '<b>HDD 3,5 inch</b><small>2 TB, 7200 vòng/phút</small>' }));
    // HDD bắt trên khay
    ruot += hop(430, 0, -80, 130, 10, 110, '#59626f', { gon: 1 });

    // Tầng 2: bo mạch chủ và mọi thứ hàn sẵn trên nó
    let bo = mat(270, 280, -146, 340, 320, '#2a6149', { g: 'bo', cls: 'kp-bo', html: `<svg viewBox="0 0 340 320" aria-hidden="true">${matBo()}</svg>` });
    const bus = (x, y, w, h, i, nguoc) => mat(x, y, -145.4, w, h, '#d9b44a', { g: 'bus', cls: `kp-bus ${w > h ? 'is-ngang' : 'is-doc'}${nguoc ? ' is-nguoc' : ''}`, html: `<i style="--q:${Math.max(w, h)}px;animation-delay:${-i * 0.37}s"></i>` });
    [352, 360, 368].forEach((y, i) => { bo += bus(289, y, 78, 3, i, i === 1); }); // CPU nối RAM
    [228, 236, 252].forEach((x, i) => { bo += bus(x, 262, 3, 150, i + 1, i === 1); }); // CPU xuống SSD, khe card đồ họa, chip ROM
    [150, 158].forEach((y, i) => { bo += bus(326, y, 156, 3, i + 2, i === 1); });
    bo += mat(252, 154, -145.4, 3, 12, '#d9b44a', { g: 'bus' });
    [[112, 430], [428, 430], [112, 132], [428, 132], [300, 430]].forEach(([x, y]) => { bo += mat(x, y, -145.3, 9, 9, '#c9ced6', { cls: 'kp-oc' }); }); // vít bắt vào cọc đỡ
    bo += hop(122, 296, -143, 40, 124, 34, '#8f98a3', { mat: '<i class="kp-iocong"></i>' }) // cụm cổng ra mặt sau
      + hop(410, 137, -143, 28, 28, 6, '#1f2a37', { g: 'bo', mat: '<small class="kp-chip">ROM</small>' })
      + hop(330, 128, -143, 40, 34, 8, '#6b7480', { mat: '<i class="kp-ke is-nho"></i>' }) // tản nhiệt chipset
      + mat(380, 228, -145.2, 24, 24, '#c9ced6', { cls: 'kp-cmos' })
      + hop(240, 412, -143, 110, 16, 18, '#6b7480', { mat: '<i class="kp-ke is-nho"></i>' }) + hop(170, 318, -143, 16, 100, 18, '#6b7480', { mat: '<i class="kp-ke is-doc"></i>' }) // tản nhiệt VRM quanh đế CPU
      + hop(420, 300, -143, 14, 66, 10, '#e9edf1', { mat: '<i class="kp-chan24"></i>' }) // đầu nguồn 24 chân
      + hop(160, 424, -143, 30, 14, 10, '#e9edf1') // nguồn CPU 8 chân
      + hop(432, 200, -143, 12, 10, 10, '#1f2a37') + hop(432, 216, -143, 12, 10, 10, '#1f2a37'); // cổng SATA
    bo += hop(240, 325, -144, 80, 80, 4, '#c9ced6', { g: 'cpu', mat: '<i class="kp-de"></i>' }) + hop(286, 330, -142, 4, 74, 4, '#9aa3ad'); // đế cắm CPU và cần gạt
    [330, 346].forEach((x) => { bo += hop(x, 296, -143, 12, 138, 6, '#1f2a37') + hop(x, 431, -141, 12, 6, 10, '#e9edf1', { gon: 1 }); }); // 2 khe RAM có lẫy trắng
    bo += hop(270, 190, -143, 200, 8, 6, '#1f2a37') + hop(200, 160, -143, 70, 6, 5, '#1f2a37'); // khe PCIe x16, PCIe x1

    // Tầng 3: linh kiện cắm lên bo mạch
    let lk = hop(240, 333, -140, 64, 64, 4, '#aab2bc', { g: 'cpu', mat: '<span class="kp-cpu"><b>CPU</b><small>3,0 GHz</small></span>' });
    [330, 346].forEach((x) => {
      lk += hop(x, 300, -128, 4, 130, 34, '#1d6b3a', { id: 'ram', g: 'ram' })
        + mat(x + 2.4, 365, -128, 34, 130, '#1d6b3a', { ry: 90, id: 'ram', g: 'ram', cls: 'kp-ram', html: thanhRam });
    });
    lk += hop(232, 268, -141, 92, 24, 4, '#1f2a37', { id: 'm2', g: 'luu', mat: '<svg viewBox="0 0 92 24" aria-hidden="true"><rect width="92" height="24" fill="#17324a"/><rect x="87" width="5" height="24" fill="#d9b44a"/><g fill="#0f1216"><rect x="4" y="3" width="20" height="18"/><rect x="27" y="3" width="20" height="18"/></g><rect x="50" y="3" width="34" height="18" fill="#ffffff"/><text x="67" y="11" font-size="6.5" font-weight="700" text-anchor="middle" fill="#1f2a37">SSD NVMe</text><text x="67" y="18.5" font-size="5.5" text-anchor="middle" fill="#1f2a37">512 GB</text></svg>' });
    lk += hop(270, 196, -90, 260, 36, 110, '#3a3f47', { id: 'gpu', g: 'gpu', mat: '<svg viewBox="0 0 260 36" aria-hidden="true"><path d="M0 0H96L112 36H0Z" fill="#2b2f36"/><path d="M196 0H260V36H180Z" fill="#2b2f36"/><g fill="#8b95a1"><rect x="10" y="15" width="70" height="5"/></g><text x="146" y="22" font-size="11" font-weight="700" text-anchor="middle" fill="#e9edf1">8 GB</text></svg>' })
      + mat(270, 195.4, -90, 260, 110, '#2b2f36', { rx: -90, id: 'gpu', g: 'gpu', cls: 'kp-gpu-quat', html: quat() + quat() + quat() })
      + hop(138, 170, -90, 5, 70, 112, '#c9ced6', { id: 'gpu', gon: 1 }) // tai bắt vít ra mặt sau thân máy
      + hop(370, 232, -60, 26, 8, 16, '#1b1e23', { id: 'gpu' }); // ổ cắm nguồn phụ của card

    // Tầng 4: tản nhiệt tháp (lá tản, ống đồng, quạt bên hông) đậy lên CPU, được nhấc ra ở chặng CPU
    const tn = hop(240, 312, -100, 110, 110, 70, '#b7bec8', { id: 'tan', g: 'cpu', duoi: 1, mat: '<i class="kp-la"></i><i class="kp-ong"></i><i class="kp-ong"></i><i class="kp-ong"></i>' })
      + hop(303, 312, -100, 16, 110, 72, '#2b2f36', { id: 'tan', gon: 1 })
      + mat(311.6, 367, -100, 68, 106, '#2b2f36', { ry: 90, id: 'tan', g: 'cpu', html: quat() });

    ruot += tang('tang1', bo + tang('tang2', lk + tang('tang3', tn + nhan(380, 432, -66, 'Tầng 4: tản nhiệt', 'tang'))
      + nhan(500, 176, -40, 'Tầng 3: CPU, RAM, SSD, card', 'tang')) + nhan(280, 450, -96, 'Tầng 2: bo mạch chủ', 'tang'));
    s += `<span class="c3-o" data-ruot="pc">${ruot}</span>`;
    s += nhan(290, 22, 70, 'Tầng 1: vỏ, bộ nguồn, ổ cứng', 'tang');
    // Nắp hông (trượt về sau rồi nhấc ra ở chặng "Mở nắp thân máy")
    s += hop(300, 0, 52, 440, 460, 4, '#4b5563', { id: 'nap', gon: 1, mat: '<svg viewBox="0 0 440 460" aria-hidden="true"><g fill="#343c48">' + lap(9, (r) => lap(13, (c) => `<circle cx="${58 + c * 13 + (r % 2) * 6.5}" cy="${72 + r * 12}" r="4"/>`)) + '</g><rect x="10" y="10" width="420" height="440" fill="none" stroke="#3b4350" stroke-width="3"/><rect x="14" y="200" width="14" height="76" rx="6" fill="#343c48"/><rect x="300" y="386" width="104" height="40" fill="#ffffff"/><text x="352" y="403" font-size="11" font-weight="700" text-anchor="middle" fill="#1f2a37">Máy số 07</text><text x="352" y="418" font-size="9" text-anchor="middle" fill="#1f2a37">Phòng Tin học</text></svg>' });
    return s;
  }

  // ============================================================
  // LAPTOP TÁCH TẦNG — bàn bên trái. Thân máy: x -1920…-1580, sâu z -55 (bản lề)…175 (mép trước)
  // ============================================================
  function laptop() {
    const X = -1750;
    let s = hop(X, -36, 20, 820, 36, 600, '#cf9f6e', { sau: 1 });
    [[X - 360, 270], [X + 360, 270], [X - 360, -230], [X + 360, -230]].forEach(([x, z]) => { s += hop(x, -720, z, 46, 684, 46, '#8d97a3'); });
    s += bong(X - 10, 70, 352, 238);
    const vo = hop(X, 0, 60, 340, 5, 230, '#3b4350', { mat: '<i class="kp-khe"></i>' }) + mat(X, 5.6, 60, 330, 220, '#3b4350', { rx: 90, cls: 'kp-lt-day' });
    const boSvg = `<path d="M0 0H250V104H150L136 84H96L84 104H0Z" fill="#2a6149"/><g fill="none" stroke="#3b7c60" stroke-width="1.5">${lap(8, (i) => `<path d="M${70 + i * 4} 52V${64 + i * 2}L${92 + i * 3} ${78 + i}"/>`)}${lap(6, (i) => `<path d="M8 ${12 + i * 4}H${30 + i * 3}L${40 + i * 3} ${22 + i * 4}"/>`)}</g><g fill="#1b1e23"><rect x="104" y="60" width="14" height="10"/><rect x="180" y="72" width="18" height="18"/><rect x="18" y="80" width="20" height="14"/></g><g fill="#b98a5a"><rect x="124" y="62" width="5" height="3"/><rect x="124" y="68" width="5" height="3"/><rect x="204" y="76" width="5" height="3"/></g>`;
    const bo = hinh(X - 40, 7, 0, 250, 104, boSvg, { rx: 90 }) // bo mạch chủ ở nửa sau
      + hop(X - 70, 6.2, -10, 30, 3, 30, '#aab2bc') // CPU hàn chết
      + mat(X + 10, 10, -10, 130, 9, '#c87533', { rx: 90 }) // ống đồng dẫn nhiệt
      + hop(X + 110, 6, -10, 64, 10, 64, '#2b2f36') + mat(X + 110, 16.6, -10, 58, 58, '#2b2f36', { rx: 90, html: quat('is-lt') })
      + hop(X - 130, 6, 10, 62, 3, 28, '#1d6b3a') + hop(X - 130, 9.5, 10, 62, 3, 28, '#1d6b3a') // 2 thanh RAM SO-DIMM
      + hop(X - 10, 6, 34, 70, 3, 16, '#17324a') // SSD M.2
      + hop(X + 120, 6, 40, 26, 3, 22, '#c9ced6') // card Wi-Fi
      + hop(X, 6, 122, 310, 9, 92, '#23272e', { mat: '<small class="kp-chip">Pin Li-ion</small>' }) + mat(X - 52, 15.6, 122, 3, 84, '#3a3f47', { rx: 90 }) + mat(X + 52, 15.6, 122, 3, 84, '#3a3f47', { rx: 90 }); // pin 3 cell
    const khung = mat(X, 18, 60, 336, 226, '#6b7480', { rx: 90, cls: 'kp-lt-khung' });
    const phim = hop(X, 20, 60, 340, 6, 230, '#b7bec8')
      + mat(X, 26.6, 22, 306, 112, '#1f2329', { rx: 90, k: 2, html: `<div class="kp-phim is-lt">${PHIM.map((h) => h.map((p) => `<i style="grid-column:span ${p[2] * 4}">${p[1].length === 1 ? (p[1] === "'" ? '&#39;' : p[1]) : ''}</i>`).join('')).join('')}</div>` })
      + mat(X, 26.6, 130, 116, 68, '#a5adb8', { rx: 90, cls: 'kp-touch' });
    const man = hop(X, 26, -60, 340, 222, 7, '#b7bec8', { mat: '<div class="kp-lt-man"><i></i></div>' });
    // Lúc laptop còn đóng: một khối lấp khe thay cho ruột máy
    s += `<span class="c3-o" data-ruot="lt-dong">${hop(X, 5.5, 60, 334, 14, 224, '#2b2f36', { gon: 1 })}</span>`;
    s += vo + nhan(X + 250, 4, 120, 'Vỏ đáy', 'lt')
      + `<span class="c3-o" data-ruot="lt">${tang('lt-bo', bo + nhan(X + 270, 8, 120, 'Bo mạch, pin, quạt', 'lt'))}${tang('lt-khung', khung + nhan(X + 260, 18, 120, 'Khung sườn', 'lt'))}</span>`
      + tang('lt-phim', phim + nhan(X + 270, 26, 120, 'Bàn phím, touchpad', 'lt'))
      + tang('lt-man', man + nhan(X + 260, 120, -60, 'Màn hình', 'lt'));
    return s;
  }

  // ============================================================
  // BẢNG TRẮNG VẼ SƠ ĐỒ VON NEUMANN — bảng có chân đứng trên sàn
  // ============================================================
  function soDo() {
    const the = (x, y, w, h, mau, id, chu, phu) => hop(x, y, -100, w, h, 24, mau, { id, g: 'kt', mat: `<div class="kp-so"><b>${chu}</b>${phu ? `<small>${phu}</small>` : ''}</div>` });
    let s = hop(1700, -44, -130, 1120, 688, 24, '#aeb6c0') + mat(1700, 300, -116, 1080, 648, '#ffffff', { cls: 'kp-bang', g: 'kt' })
      + hop(1700, -52, -96, 1120, 12, 44, '#c9ced6') + hop(1480, -40, -92, 60, 9, 9, '#c8402f') + hop(1560, -40, -92, 60, 9, 9, '#2f7fc4') + hop(1980, -40, -94, 90, 22, 26, '#3a3f47'); // khay bút, 2 bút, đồ lau
    [1230, 2170].forEach((x) => { s += hop(x, -700, -132, 30, 656, 24, '#8d97a3') + hop(x, -720, -110, 34, 20, 320, '#8d97a3'); });
    s += mat(1700, 556, -114, 620, 46, 'transparent', { id: 'kt-bus', k: 3, cls: 'kp-trong kp-tieude', html: 'Mô hình Von Neumann, 1945' });
    s += the(1360, 260, 200, 110, '#2f7fc4', 'kt-vao', 'Thiết bị vào', 'bàn phím, chuột');
    s += hop(1700, 220, -100, 300, 200, 24, '#1f2a37', { id: 'kt-cpu', g: 'kt', mat: '<div class="kp-so is-tren"><b>Bộ xử lý (CPU)</b></div>' });
    s += the(2040, 260, 200, 110, '#b85c0a', 'kt-ra', 'Thiết bị ra', 'màn hình, loa');
    s += the(1700, 20, 300, 110, '#2b7d4b', 'kt-nho', 'Bộ nhớ', 'chương trình và dữ liệu');
    s += mat(1505, 315, -100, 80, 30, '#1f2a37', { id: 'kt-bus', cls: 'kp-mui' }) + mat(1895, 315, -100, 80, 30, '#1f2a37', { id: 'kt-bus', cls: 'kp-mui' })
      + mat(1700, 175, -100, 70, 30, '#1f2a37', { id: 'kt-bus', cls: 'kp-mui2', rz: 90 }) + mat(1790, 175, -100, 90, 26, 'transparent', { id: 'kt-bus', k: 4, cls: 'kp-trong kp-chu-bus', html: 'Bus' });
    // Gói dữ liệu chạy theo mũi tên: vào, lên xuống bộ nhớ, ra
    s += mat(1505, 315, -98, 80, 14, 'transparent', { id: 'kt-bus', cls: 'kp-trong kp-tin', html: '<i style="--q:80px"></i>' })
      + mat(1895, 315, -98, 80, 14, 'transparent', { id: 'kt-bus', cls: 'kp-trong kp-tin is-ra', html: '<i style="--q:80px"></i>' })
      + mat(1700, 175, -98, 70, 14, 'transparent', { id: 'kt-bus', rz: 90, cls: 'kp-trong kp-tin is-nho', html: '<i style="--q:70px"></i>' });
    // Bên trong CPU (chặng chu trình lệnh): chạy thử một lệnh cộng 5 với 3
    s += hop(1625, 300, -86, 120, 70, 8, '#2f7fc4', { id: 'kt-cu', g: 'cpu-trong', mat: '<div class="kp-so is-nho is-cu"><b>CU</b><small>điều khiển</small></div>' })
      + hop(1775, 300, -86, 120, 70, 8, '#2b7d4b', { id: 'kt-alu', g: 'cpu-trong', mat: '<div class="kp-so is-nho is-alu"><b>ALU</b><small>tính, so sánh</small></div>' })
      + hop(1700, 228, -86, 270, 62, 8, '#b85c0a', { id: 'kt-tg', g: 'cpu-trong', mat: '<div class="kp-so is-nho"><b>Thanh ghi</b><div class="kp-lenh"><small>lệnh: CỘNG 5, 3</small><small>cần cộng, hai số: 5 và 3</small><small>kết quả: 8</small></div></div>' });
    s += mat(1700, 470, -96, 540, 50, '#ffffff', { id: 'kt-vong', k: 4, cls: 'kp-vong', g: 'cpu-trong', html: '<span>1. Lấy lệnh</span><i>→</i><span>2. Giải mã</span><i>→</i><span>3. Thực hiện</span>' });
    return s;
  }

  function nhanTen() {
    return nhan(-520, 24, 62, 'Bàn phím', 'vao', 0.26) + nhan(-230, 34, 100, 'Chuột', 'vao', 0.26)
      + nhan(-520, 424, -150, 'Màn hình', 'ra', 0.26) + nhan(-860, 178, -100, 'Loa', 'ra', 0.26) + nhan(-180, 178, -100, 'Loa', 'ra', 0.26)
      + nhan(300, 470, -50, 'Thân máy', 'than')
      + nhan(394, 388, -96, 'Bo mạch chủ', 'bo', 0.26) + nhan(400, 104, -96, 'Chip ROM (BIOS)', 'bo', 0.24) + nhan(168, 246, -120, 'Bus', 'bus', 0.28)
      + nhan(240, 553, -16, 'Tản nhiệt và quạt', 'cpu', 0.24) + nhan(240, 404, -110, 'CPU', 'cpu', 0.24)
      + nhan(338, 434, -36, 'RAM', 'ram')
      + nhan(160, 298, -74, 'SSD M.2', 'luu', 0.24) + nhan(366, 50, 80, 'HDD', 'luu', 0.24)
      + nhan(270, 243, 40, 'Card đồ họa (GPU)', 'gpu', 0.26) + nhan(190, 104, -12, 'Bộ nguồn (PSU)', 'nguon', 0.26);
  }
  // Khối cam của một lần bấm phím (mặt trước ghi mã đang mang theo), và tên chặng nó đang qua
  const chamCam = () => `<span class="kp-cham" data-id="cham">${hop(0, -20, 0, 40, 40, 40, '#e8590c', { sau: 1, mat: '<b class="kp-cham-ma">A</b>' })}<span class="kp-cham-ten"></span></span>`;

  global.EduKhamPhaCanh = { PHIM, dung: () => phong() + banMay() + thanMay() + laptop() + soDo() + nhanTen() + chamCam() };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.EduKhamPhaCanh;
})(typeof window !== 'undefined' ? window : globalThis);
