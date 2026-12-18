/* ============================================================
   js/kham-pha/kp-app.js — trang kham-pha-may-tinh.html: dựng cảnh 3D (bàn máy tính, thân máy mở được, sơ đồ Von Neumann),
   chạy camera theo cuộn (js/canh3d.js), kéo linh kiện ra theo cuộn, chấm cam đi theo một lần bấm phím, câu tự kiểm tra.
   Nạp SAU js/canh3d.js và js/kham-pha/kp-core.js. Tiến độ lưu trên máy (localStorage eduquiz_khampha_v1), 0 Firebase.
   ============================================================ */
(function (global) {
  'use strict';
  const C3 = global.EduCanh3D, K = global.EduKhamPha, A = global.EduKhamPhaAnh; // A: ảnh thật (kp-anh.js), có thể thiếu
  if (!C3 || !K) return;
  const { esc, mat, hop } = C3;
  const nhan = (x, y, z, chu, g) => C3.nhan(x, y, z, chu, g, 0, 0.32); // cảnh to, camera xa: nhãn to hơn ở Tham quan phòng
  const $ = (s) => document.querySelector(s);
  const LUU = 'eduquiz_khampha_v1';
  const doc = () => { try { return JSON.parse(localStorage.getItem(LUU)) || {}; } catch (e) { return {}; } };
  const ghi = (o) => { try { localStorage.setItem(LUU, JSON.stringify(Object.assign(doc(), o))); } catch (e) { /* bộ nhớ đầy / chế độ riêng tư: bỏ qua */ } };
  // Bài Phần cứng ở trang chủ (quiz-engine.js § _selectMinitestFromUrl)
  const LUYEN = 'index.html?ct=IC3&cap=LV1&bai=' + encodeURIComponent('Bài 1. Tìm hiểu phần cứng cơ bản của máy tính');

  // ============================================================
  // CẢNH
  // ============================================================
  function banMay() {
    let s = mat(-150, 600, -360, 4200, 1800, '#e3ecf3') // tường
      + hop(-150, -40, 0, 1900, 40, 640, '#c99a6b', { sau: 1 });
    // Màn hình (có cửa sổ soạn thảo: chữ A hiện khi chấm cam tới nơi)
    s += hop(-520, 0, -150, 170, 6, 90, '#2b2f36') + hop(-520, 6, -170, 26, 90, 14, '#2b2f36', { gon: 1 })
      + hop(-520, 90, -160, 540, 330, 20, '#2b2f36', { g: 'ra' })
      + mat(-520, 255, -149.4, 510, 300, '#3a7bbf', { k: 2, g: 'ra', cls: 'kp-man', id: 'manhinh', html: '<div class="kp-cs"><b>Soạn thảo</b><p><span class="kp-chuA">A</span><i></i></p></div><u></u>' });
    // 2 loa, bàn phím, chuột
    [-860, -180].forEach((x) => { s += hop(x, 0, -110, 90, 170, 90, '#3a3f47', { g: 'ra', mat: '<i class="kp-loa"></i><i class="kp-loa is-to"></i>' }); });
    s += hop(-520, 0, 150, 440, 16, 150, '#3a3f47', { g: 'vao' })
      + mat(-520, 16.6, 150, 420, 130, '#4a505a', { rx: 90, k: 2, g: 'vao', html: `<div class="kp-phim">${Array.from({ length: 48 }, (_, i) => `<i${i === 25 ? ' class="is-a"' : ''}>${i === 25 ? 'A' : ''}</i>`).join('')}</div>` })
      + hop(-230, 0, 150, 60, 22, 100, '#4a505a', { g: 'vao' });
    return s;
  }
  // Một tầng chuyển động: các khối bên trong đi theo nhau (chặng "Cấu trúc phân tầng"), lồng được vào nhau
  const tang = (id, html) => `<span class="c3-o" data-id="${id}">${html}</span>`;
  const quat = (cls) => `<i class="kp-quat${cls ? ' ' + cls : ''}"></i>`;
  function thanMay() {
    let s = '';
    // Tầng 1: vỏ thân máy (khay sau, nóc, đáy, mặt trước có nút nguồn và cổng USB, mặt sau có cổng), bộ nguồn, ổ HDD
    s += mat(300, 230, -150, 440, 460, '#3b4350', { g: 'than' })
      + mat(300, 460, -50, 440, 200, '#4b5563', { rx: 90, g: 'than' }) + mat(300, 0.6, -50, 440, 200, '#2b2f36', { rx: 90 })
      + mat(520, 230, -50, 200, 460, '#2b2f36', { ry: 90, g: 'than', html: '<i class="kp-nguon-nut"></i><b class="kp-usb"></b><b class="kp-usb"></b><b class="kp-jack"></b>', cls: 'kp-mattruoc' })
      + mat(80, 230, -50, 200, 460, '#2b2f36', { ry: -90, g: 'than', cls: 'kp-matsau', html: '<i></i><i></i><i></i><i></i><b></b>' });
    [110, 490].forEach((x) => { [-130, 30].forEach((z) => { s += hop(x, -8, z, 30, 8, 30, '#1b1e23', { gon: 1 }); }); }); // chân đế cao su
    s += hop(190, 0, -80, 200, 100, 130, '#2b2f36', { g: 'nguon', mat: '<small class="kp-psu">220 V AC<br>→ 12 V, 5 V, 3,3 V DC</small>' })
      + mat(190, 100.6, -80, 150, 110, '#2b2f36', { rx: 90, g: 'nguon', cls: 'kp-luoi', html: quat('is-luoi') });
    s += hop(455, 100, -126, 22, 236, 14, '#1b1e23', { gon: 1 }); // bó cáp nguồn đi lên đầu 24 chân
    s += hop(430, 10, -80, 120, 30, 100, '#9aa3ad', { id: 'hdd', g: 'luu', mat: '<small class="kp-chip is-toi">HDD</small>' })
      + mat(430, 40.6, -80, 120, 100, '#9aa3ad', { rx: 90, k: 2, id: 'hdd', g: 'luu', cls: 'kp-hdd', html: '<b>HDD 3,5 inch</b><small>2 TB · 7200 vòng/phút</small>' });

    // Tầng 2: bo mạch chủ và mọi thứ hàn sẵn trên nó
    let bo = mat(270, 280, -146, 340, 320, '#2f6b4f', { g: 'bo', cls: 'kp-bo' });
    [352, 360, 368].forEach((y) => { bo += mat(289, y, -145.4, 78, 3, '#d9b44a', { g: 'bus' }); });
    [228, 236, 252].forEach((x) => { bo += mat(x, 262, -145.4, 3, 150, '#d9b44a', { g: 'bus' }); }); // CPU xuống SSD, khe card đồ họa, chip ROM
    [150, 158].forEach((y) => { bo += mat(326, y, -145.4, 156, 3, '#d9b44a', { g: 'bus' }); });
    bo += mat(252, 154, -145.4, 3, 12, '#d9b44a', { g: 'bus' });
    [[112, 430], [428, 430], [112, 132], [428, 132], [300, 430]].forEach(([x, y]) => { bo += mat(x, y, -145.3, 9, 9, '#c9ced6', { cls: 'kp-oc' }); }); // lỗ vít bắt cọc đỡ
    bo += hop(410, 137, -143, 28, 28, 6, '#1f2a37', { g: 'bo', mat: '<small class="kp-chip">ROM</small>' })
      + hop(330, 128, -143, 40, 34, 8, '#6b7480', { mat: '<i class="kp-ke is-nho"></i>' }) // tản nhiệt chipset
      + mat(380, 228, -145.2, 24, 24, '#c9ced6', { cls: 'kp-cmos' })
      + hop(240, 410, -143, 110, 16, 18, '#6b7480', { mat: '<i class="kp-ke is-nho"></i>' }) + hop(176, 318, -143, 16, 100, 18, '#6b7480', { mat: '<i class="kp-ke is-doc"></i>' }) // tản nhiệt VRM quanh đế CPU
      + hop(420, 300, -143, 14, 66, 10, '#e9edf1', { mat: '<i class="kp-chan24"></i>' }) + hop(441, 326, -134, 30, 14, 12, '#1b1e23', { gon: 1 }) // đầu nguồn 24 chân và cáp
      + hop(130, 424, -143, 30, 14, 10, '#e9edf1') // nguồn CPU 8 chân
      + hop(432, 200, -143, 12, 10, 10, '#1f2a37') + hop(432, 216, -143, 12, 10, 10, '#1f2a37'); // cổng SATA
    bo += hop(240, 325, -144, 80, 80, 4, '#c9ced6', { g: 'cpu', mat: '<i class="kp-de"></i>' }) + hop(286, 330, -142, 4, 74, 4, '#9aa3ad'); // đế cắm CPU và cần gạt
    [330, 346].forEach((x) => { bo += hop(x, 296, -143, 12, 138, 6, '#1f2a37'); }); // 2 khe RAM
    bo += hop(270, 190, -143, 200, 8, 6, '#1f2a37') + hop(200, 160, -143, 70, 6, 5, '#1f2a37'); // khe PCIe x16, PCIe x1

    // Tầng 3: linh kiện cắm lên bo mạch
    let lk = hop(240, 335, -140, 60, 60, 4, '#9aa3ad', { g: 'cpu', mat: '<b class="kp-chip">CPU</b>' });
    [330, 346].forEach((x) => {
      lk += hop(x, 300, -128, 8, 130, 34, '#1d6b3a', { id: 'ram', g: 'ram' })
        + mat(x + 4.2, 365, -128, 34, 130, '#1d6b3a', { ry: 90, id: 'ram', g: 'ram', cls: 'kp-ram', html: '<i></i><i></i><i></i><i></i><b></b>' });
    });
    lk += hop(232, 268, -141, 80, 22, 4, '#1f2a37', { id: 'm2', g: 'luu', mat: '<span class="kp-m2"><b>SSD NVMe</b></span>' });
    lk += hop(270, 196, -90, 260, 36, 110, '#3a3f47', { id: 'gpu', g: 'gpu', mat: '<i class="kp-gpu-soc"></i>' })
      + mat(270, 195.4, -90, 250, 104, '#2b2f36', { rx: -90, id: 'gpu', g: 'gpu', cls: 'kp-gpu-quat', html: quat() + quat() + quat() })
      + hop(138, 170, -90, 5, 70, 112, '#c9ced6', { id: 'gpu', gon: 1 }) // tai bắt vít ra mặt sau thân máy
      + hop(370, 232, -60, 26, 8, 16, '#1b1e23', { id: 'gpu' }); // ổ cắm nguồn phụ của card

    // Tầng 4: tản nhiệt tháp (lá tản, ống đồng, quạt bên hông) đậy lên CPU, được nhấc ra ở chặng CPU
    let tn = hop(240, 312, -100, 110, 110, 70, '#b7bec8', { id: 'tan', g: 'cpu', mat: '<i class="kp-la"></i><i class="kp-ong"></i><i class="kp-ong"></i><i class="kp-ong"></i>' })
      + mat(298, 367, -100, 66, 106, '#2b2f36', { ry: 90, id: 'tan', g: 'cpu', html: quat() });

    s += tang('tang1', bo + tang('tang2', lk + tang('tang3', tn + nhan(410, 330, -66, 'Tầng 4: tản nhiệt', 'tang'))
      + nhan(330, 446, -110, 'Tầng 3: CPU, RAM, SSD, card đồ họa', 'tang')) + nhan(150, 448, -144, 'Tầng 2: bo mạch chủ', 'tang'));
    s += nhan(300, 470, 54, 'Tầng 1: vỏ, bộ nguồn, ổ cứng', 'tang');
    // Nắp hông (tháo ra ở chặng "Mở nắp")
    s += hop(300, 0, 52, 440, 460, 4, '#4b5563', { id: 'nap', gon: 1, mat: '<i class="kp-ke"></i>' });
    return s;
  }
  // Laptop tách tầng, đặt trên bàn phụ bên trái. Thân máy: x -1920…-1580, sâu z -55 (bản lề)…175 (mép trước)
  function laptop() {
    const X = -1750;
    let s = hop(X, -40, 60, 820, 40, 560, '#c99a6b', { sau: 1 });
    const vo = hop(X, 0, 60, 340, 5, 230, '#3b4350', { mat: '<i class="kp-khe"></i>' }) + mat(X, 5.6, 60, 330, 220, '#3b4350', { rx: 90, cls: 'kp-lt-day' });
    let bo = mat(X - 40, 7, 0, 250, 104, '#2f6b4f', { rx: 90 }) // bo mạch chủ ở nửa sau
      + hop(X - 70, 6.2, -10, 30, 3, 30, '#9aa3ad') // CPU hàn chết
      + mat(X + 10, 10, -10, 130, 9, '#c87533', { rx: 90 }) // ống đồng dẫn nhiệt
      + hop(X + 110, 6, -10, 64, 10, 64, '#2b2f36') + mat(X + 110, 16.6, -10, 58, 58, '#2b2f36', { rx: 90, html: quat('is-lt') })
      + hop(X - 130, 6, 10, 62, 3, 28, '#1d6b3a') + hop(X - 130, 9.5, 10, 62, 3, 28, '#1d6b3a') // 2 thanh RAM SO-DIMM
      + hop(X - 10, 6, 34, 70, 3, 16, '#1f2a37') // SSD M.2
      + hop(X + 120, 6, 40, 26, 3, 22, '#c9ced6') // card Wi-Fi
      + hop(X, 6, 122, 310, 9, 92, '#23272e', { mat: '<small class="kp-chip">PIN Li-ion</small>' });
    const khung = mat(X, 18, 60, 336, 226, '#6b7480', { rx: 90, cls: 'kp-lt-khung' });
    const phim = hop(X, 20, 60, 340, 6, 230, '#b7bec8', { gon: 1 })
      + mat(X, 26.6, 28, 300, 110, '#2b2f36', { rx: 90, k: 2, html: `<div class="kp-phim is-lt">${'<i></i>'.repeat(60)}</div>` })
      + mat(X, 26.6, 128, 110, 62, '#9aa3ad', { rx: 90, cls: 'kp-touch' });
    const man = hop(X, 26, -60, 340, 222, 7, '#b7bec8', { mat: '<div class="kp-lt-man"><b>Màn hình</b></div>' });
    s += vo + nhan(X + 250, 4, 120, 'Vỏ đáy', 'lt')
      + tang('lt-bo', bo + nhan(X + 270, 8, 120, 'Bo mạch, pin, quạt', 'lt'))
      + tang('lt-khung', khung + nhan(X + 260, 18, 120, 'Khung sườn', 'lt'))
      + tang('lt-phim', phim + nhan(X + 270, 26, 120, 'Bàn phím, touchpad', 'lt'))
      + tang('lt-man', man + nhan(X + 260, 120, -60, 'Màn hình', 'lt'));
    return s;
  }
  function soDo() {
    const the = (x, y, w, h, mau, id, chu, phu) => hop(x, y, -100, w, h, 24, mau, { id, g: 'kt', mat: `<div class="kp-so"><b>${chu}</b>${phu ? `<small>${phu}</small>` : ''}</div>` });
    let s = mat(1700, 300, -116, 1080, 640, '#ffffff', { cls: 'kp-bang', g: 'kt' });
    s += the(1360, 260, 200, 110, '#2f7fc4', 'kt-vao', 'Thiết bị vào', 'bàn phím, chuột');
    s += hop(1700, 220, -100, 300, 200, 24, '#1f2a37', { id: 'kt-cpu', g: 'kt', mat: '<div class="kp-so is-tren"><b>Bộ xử lý (CPU)</b></div>' });
    s += the(2040, 260, 200, 110, '#e08a2c', 'kt-ra', 'Thiết bị ra', 'màn hình, loa');
    s += the(1700, 20, 300, 110, '#3f9a62', 'kt-nho', 'Bộ nhớ', 'chương trình và dữ liệu');
    s += mat(1505, 315, -100, 80, 30, '#1f2a37', { id: 'kt-bus', cls: 'kp-mui' }) + mat(1895, 315, -100, 80, 30, '#1f2a37', { id: 'kt-bus', cls: 'kp-mui' })
      + mat(1700, 175, -100, 70, 30, '#1f2a37', { id: 'kt-bus', cls: 'kp-mui2', rz: 90 }) + mat(1790, 175, -100, 90, 26, 'transparent', { id: 'kt-bus', k: 4, cls: 'kp-chu-bus', html: 'Bus' });
    // Bên trong CPU (chặng chu trình lệnh)
    s += hop(1625, 300, -86, 120, 70, 8, '#2f7fc4', { id: 'kt-cu', g: 'cpu-trong', mat: '<div class="kp-so is-nho"><b>CU</b><small>điều khiển</small></div>' })
      + hop(1775, 300, -86, 120, 70, 8, '#3f9a62', { id: 'kt-alu', g: 'cpu-trong', mat: '<div class="kp-so is-nho"><b>ALU</b><small>tính, so sánh</small></div>' })
      + hop(1700, 232, -86, 250, 54, 8, '#e08a2c', { id: 'kt-tg', g: 'cpu-trong', mat: '<div class="kp-so is-nho"><b>Thanh ghi</b></div>' });
    s += mat(1700, 470, -96, 520, 50, '#ffffff', { id: 'kt-vong', k: 4, cls: 'kp-vong', g: 'cpu-trong', html: '<span>1. Lấy lệnh</span><i>→</i><span>2. Giải mã</span><i>→</i><span>3. Thực hiện</span><i>↺</i>' });
    return s;
  }
  function nhanTen() {
    return nhan(-520, 40, 165, 'Bàn phím', 'vao') + nhan(-230, 30, 165, 'Chuột', 'vao')
      + nhan(-520, 432, -150, 'Màn hình', 'ra') + nhan(-860, 180, -100, 'Loa', 'ra') + nhan(-180, 180, -100, 'Loa', 'ra')
      + nhan(300, 470, -50, 'Thân máy', 'than')
      + nhan(150, 446, -140, 'Bo mạch chủ', 'bo') + nhan(410, 168, -138, 'Chip ROM (BIOS)', 'bo') + nhan(328, 170, -140, 'Bus', 'bus')
      + nhan(240, 668, 18, 'Tản nhiệt và quạt', 'cpu') + nhan(240, 398, -136, 'CPU', 'cpu')
      + nhan(338, 434, -36, 'RAM', 'ram')
      + nhan(232, 294, -78, 'SSD M.2', 'luu') + nhan(430, 44, 42, 'HDD', 'luu')
      + nhan(270, 236, 34, 'Card đồ họa (GPU)', 'gpu') + nhan(190, 104, -12, 'Bộ nguồn (PSU)', 'nguon');
  }
  // Chấm cam của một lần bấm phím, và tên chặng nó đang qua
  const chamCam = () => `<span class="kp-cham" data-id="cham">${hop(0, -18, 0, 36, 36, 36, '#e8590c', { sau: 1 })}<span class="kp-cham-ten"></span></span>`;

  // ============================================================
  // TRANG
  // ============================================================
  function theHtml(c, i, n) {
    const cuoi = i === n - 1;
    const quiz = cuoi ? `<ol class="kp-quiz">${K.CAU.map((q, qi) => `<li data-cau="${qi}"><p>${esc(q.hoi)}</p><div class="kp-chon">${q.chon.map((x, ci) => `<button type="button" data-chon="${ci}">${esc(x)}</button>`).join('')}</div><p class="kp-giai" aria-live="polite"></p></li>`).join('')}</ol><p class="kp-diem" aria-live="polite"></p>` : '';
    const nut = cuoi
      ? `<a class="kp-btn" href="${LUYEN}">Luyện bài Phần cứng</a><a class="kp-btn is-phu" href="index.html">Về trang chủ</a><button type="button" class="kp-btn is-phu" data-den="0">Xem lại từ đầu</button>`
      : c.id === 'thaolap'
        ? '<button type="button" class="kp-btn" data-hd="pc">Tháo lắp PC</button><button type="button" class="kp-btn" data-hd="laptop">Tháo lắp laptop</button><button type="button" class="kp-btn is-phu" data-tiep>Tiếp</button>'
        : '<button type="button" class="kp-btn" data-tiep>Tiếp</button>';
    // Ảnh chụp thật của bộ phận (bấm: mở hướng dẫn đúng bước có ảnh, ảnh to, ghi công tác giả)
    const id = A && A.THE_ANH[c.id], a = id && A.ANH[id];
    const hinh = a ? `<button type="button" class="kp-anh-nho" data-xem-anh="${id}"><img src="${A.src(id)}" alt="" width="${a.w}" height="${a.h}" loading="lazy" decoding="async"><span>Ảnh thật. Bấm để xem to</span></button>` : '';
    return `<section class="kp-c${cuoi ? ' is-cuoi' : ''}" id="kpC${i}" data-k="${i}" aria-labelledby="kpH${i}"><div class="kp-the">
      <small class="kp-so-chang">${i + 1}/${n}</small><h2 id="kpH${i}">${esc(c.ten)}</h2><p>${esc(c.chu)}</p>${hinh}
      ${i === 0 ? '<p class="kp-goi">Cuộn xuống, vuốt, dùng phím mũi tên hoặc bấm Tiếp.</p>' : ''}${quiz}
      <div class="kp-nut">${nut}</div></div></section>`;
  }

  function chay() {
    const cuon = $('.kp-cuon'), tg = $('.kp-tg'), ds = K.CHUONG, n = ds.length;
    const k0 = ds.findIndex((c) => c.id === location.hash.slice(1)); // đọc trước khi bộ máy cuộn ghi #chặng-đầu lên địa chỉ
    tg.innerHTML = banMay() + thanMay() + laptop() + soDo() + nhanTen() + chamCam();
    cuon.insertAdjacentHTML('beforeend', ds.map((c, i) => theHtml(c, i, n)).join(''));
    $('.kp-cham-list').innerHTML = ds.map((c, i) => `<li><button type="button" data-den="${i}" aria-label="Chặng ${i + 1}: ${esc(c.ten)}"></button></li>`).join('');

    // Đồ vật chuyển động theo cuộn: nhớ transform gốc, mỗi khung hình đặt độ lệch phía trước
    const dong = [...tg.querySelectorAll('[data-id]')].map((el) => ({ el, id: el.dataset.id, goc: el.style.transform }));
    const cham = dong.find((d) => d.id === 'cham'), chamTen = tg.querySelector('.kp-cham-ten'), man = tg.querySelector('[data-id="manhinh"]');
    const KT = { 'kt-vao': 'vao', 'kt-cpu': 'cpu', 'kt-ra': 'ra', 'kt-nho': 'nho', 'kt-bus': 'bus', 'kt-cu': 'cu', 'kt-alu': 'alu', 'kt-tg': 'tg', 'kt-vong': 'vong' };
    let tenCu = '';
    function onVe(f) {
      dong.forEach((d) => {
        if (d === cham) return;
        if (KT[d.id]) { const u = K.hien(KT[d.id], f); d.el.style.opacity = u.toFixed(3); d.el.style.transform = `translate3d(0,${(40 * (1 - u)).toFixed(1)}px,0) ${d.goc}`; return; }
        if (d.id === 'manhinh') return;
        const l = K.lech(d.id, f);
        d.el.style.transform = l.u ? `translate3d(${l.v[0]}px,${-l.v[1]}px,${l.v[2]}px) ${d.goc}` : d.goc;
        if (d.id === 'nap') d.el.style.opacity = (1 - l.u).toFixed(3);
      });
      const w = K.duong(f);
      cham.el.style.display = w.hien ? '' : 'none';
      if (w.hien) {
        cham.el.style.transform = `translate3d(${w.p[0].toFixed(1)}px,${(-w.p[1]).toFixed(1)}px,${w.p[2].toFixed(1)}px)`;
        if (w.ten !== tenCu) { tenCu = w.ten; chamTen.textContent = w.ten; }
      }
      man.classList.toggle('co-chu', f >= 10.85);
    }

    const may = C3.chay({
      cuon, canh: $('.kp-canh'), tg, ds,
      goc: (w, h) => Math.max(w * (w >= 900 ? 0.6 : 0.62), h * 0.55),
      onChang: (k) => {
        cuon.querySelectorAll('.kp-c').forEach((s, i) => s.classList.toggle('is-on', i === k));
        document.querySelectorAll('.kp-cham-list [data-den]').forEach((x, i) => { if (i === k) x.setAttribute('aria-current', 'step'); else x.removeAttribute('aria-current'); x.classList.toggle('is-qua', i <= k); });
        const d = doc(); if (!(d.max >= k)) ghi({ max: k });
        if (location.hash !== '#' + ds[k].id) history.replaceState(null, '', '#' + ds[k].id);
      },
      onKhung: (f) => { $('.kp-thanh i').style.transform = `scaleX(${Math.min(1, f / (n - 1))})`; },
      onVe,
    });
    onVe(0);

    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tiep]'), d = e.target.closest('[data-den]'), c = e.target.closest('[data-chon]');
      if (t) { may.den(may.k() + 1); return; }
      if (d) { may.den(+d.dataset.den); return; }
      if (c) traLoi(c);
    });
    // Mở thẳng một chặng: kham-pha-may-tinh.html#cpu
    if (k0 > 0) requestAnimationFrame(() => { cuon.scrollTop = k0 * cuon.clientHeight; });
    // Đổi # khi đang ở trang (bấm link tới một chặng): cuộn tới chặng đó
    global.addEventListener('hashchange', () => { const k = ds.findIndex((c) => c.id === location.hash.slice(1)); if (k >= 0 && k !== may.k()) may.den(k); });
    cuon.focus({ preventScroll: true });
    global.EduKhamPhaApp = { may };
  }

  function traLoi(b) {
    const li = b.closest('[data-cau]'), i = +li.dataset.cau;
    if (li.classList.contains('is-xong')) return;
    const kq = K.cham(i, b.dataset.chon);
    li.classList.add('is-xong', kq.dung ? 'is-dung' : 'is-sai');
    b.classList.add(kq.dung ? 'is-dung' : 'is-sai');
    li.querySelectorAll('[data-chon]').forEach((x) => { x.disabled = true; if (+x.dataset.chon === K.CAU[i].dung) x.classList.add('is-dap-an'); });
    li.querySelector('.kp-giai').textContent = (kq.dung ? 'Đúng. ' : `Chưa đúng, đáp án là ${kq.dapAn}. `) + kq.giai;
    const xong = document.querySelectorAll('.kp-quiz li.is-xong').length, dung = document.querySelectorAll('.kp-quiz li.is-dung').length;
    if (xong === K.CAU.length) { document.querySelector('.kp-diem').textContent = `Em đúng ${dung}/${K.CAU.length} câu.`; ghi({ cau: dung, xong: 1 }); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', chay); else chay();
})(window);
