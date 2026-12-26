/* ============================================================
   js/arena/arena-ban-art.js — vẽ nhân vật học sinh theo bộ đồ (arena-ban-core.js). SVG tự vẽ, nét viền nâu như np-art.js,
   mảng phẳng 2 sắc độ, không gradient, không id nên chèn bao nhiêu bạn trong trang cũng được.
     EduArenaBan.svg(look, { mat })   khung 64×104, chân ở y≈97; lớp np-kid/leg/arm để dùng chung cử động trên sân đấu
     EduArenaBan.svg(look, { khoi, that, dang, doc, cap })   dáng người ngoài sân trường: that = đầu nhỏ lại, chân dài ra, mặt quay nghiêng,
                                      viền mảnh, có sẵn hình nhìn từ sau lưng (lớp bn-sau, hiện khi .is-lung); dang = 'xom' ngồi xổm, 'ngoi' ngồi ghế;
                                      doc = đang đọc sách; cap = đeo cặp
     EduArenaBan.head(look)           chỉ phần đầu, cho bảng xếp hạng và ô chọn tóc
   ============================================================ */
(function (global) {
  'use strict';
  const C = global.EduArenaBanCore;
  const K = '#3a2a1e';
  const o = (w) => `stroke="${K}" stroke-width="${w || 1.5}" stroke-linejoin="round" stroke-linecap="round"`;
  const p = (d, f, w) => `<path d="${d}" fill="${f}" ${o(w)}/>`;
  const f = (d, c) => `<path d="${d}" fill="${c}"/>`;
  const l = (d, w, c) => `<path d="${d}" fill="none" stroke="${c || K}" stroke-width="${w || 1.2}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const e = (x, y, a, b, c, w) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"${w === 0 ? '' : ' ' + o(w)}/>`;
  const DA = { a: ['#fbd9b8', '#f0bc95'], b: ['#f6c79d', '#e5a97c'], c: ['#e3a876', '#cb8a58'], d: ['#b97a4e', '#9a5f39'] };
  const TOC = { dinh: ['#2b2320', '#4a3c35'], ngan: ['#332824', '#54433b'], re: ['#4a3126', '#6b4838'], xoan: ['#2b2320', '#4a3c35'], bob: ['#5a3d30', '#7b5645'], bim: ['#33261f', '#54402f'], duoi: ['#4a3126', '#6b4838'], dai: ['#2b2320', '#4a3c35'] };
  const SAO = (x, y, r) => { let d = ''; for (let k = 0; k < 10; k++) { const a = Math.PI * k / 5 - Math.PI / 2, q = k % 2 ? r * .42 : r; d += (k ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } return f(d + 'z', '#ffd23f'); };

  // ── Tóc: phần sau gáy vẽ trước thân, phần mái vẽ sau mặt ──
  const SAU = {
    bob: (t) => p('M11 25q-3 20 5 23 7 2 8-6h17q1 8 8 6 8-3 5-23z', t[0]),
    bim: (t) => p('M14 34q-9 2-9 14 0 8 5 11 5-4 5-12l3-9zM50 34q9 2 9 14 0 8-5 11-5-4-5-12l-3-9z', t[0]) + p('M6.500 46h8M49.500 46h8', 'none', 2.6).replace(/stroke="[^"]+"/, 'stroke="#d63a2f"'),
    duoi: (t) => p('M46 12q18 0 15 22-1 12-8 17 1-14-8-22z', t[0]) + e(48.500, 17, 2.8, 3.8, '#d63a2f', 1.1),
    dai: (t) => p('M12 22q-6 26-2 44 8 4 12-2h20q4 6 12 2 4-18-2-44z', t[0]) + l('M14 38q-2 12 0 22M50 38q2 12 0 22', 1.4, t[1]),
  };
  const MAI = {
    dinh: (t) => p('M12 29q-3-8 0-13l3 1-1-6 5 1 0-6 5 3 3-6 4 5 5-5 2 6 5-3 0 6 5-1-1 6 4 0q2 5-1 12l-3-6-4-2-4 2-5-3-5 3-5-3-5 3-4-1-3 3z', t[0]) + f('M20 14l4-4 2 5zM31 11l5-4 1 6zM42 14l4-2-1 5z', t[1]),
    ngan: (t) => p('M11.500 29q-4-24 20.500-25 24.500 1 20.500 25l-4-7q-5 2-9-1-4 3-8 0-5 3-9 0-4 2-7 1z', t[0]) + l('M19 13q6-5 13-5', 2.6, t[1]),
    re: (t) => p('M11.500 30q-4-25 21-26 24 1 20 26l-3-9q-9 0-16-9-5 9-18 11z', t[0]) + l('M36 8q8 2 12 9', 2.4, t[1]),
    xoan: (t) => p('M12 29q-6-3-3-8-4-6 3-9-1-7 7-6 3-6 9-3 6-4 10 1 7-2 8 4 7 0 5 7 5 4 1 9 1 4-4 5-1-6-5-8-4 2-7-1-5 3-8 0-5 2-8 0-5 2-8 9z', t[0]) + l('M18 13q3-3 6-1M32 9q4-2 6 1M44 14q3 0 4 3', 1.8, t[1]),
    bob: (t) => p('M11 33q-4-28 21-29.500 25 1.500 21 29.500l-4-9q-10 0-15-8-6 8-19 9z', t[0]) + p('M32 4q-2-4 2-4.500', 'none', 1.8) + l('M19 14q5-6 12-6', 2.6, t[1]),
    bim: (t) => p('M11.500 30q-3-25 20.500-26 23.500 1 20.500 26-2-9-9-13-5-2-11.500-9-6.500 7-11.500 9-7 4-9 13z', t[0]) + l('M32 4v5', 1.2) + l('M18 15q4-5 10-7M46 15q-4-5-10-7', 1.8, t[1]),
    duoi: (t) => p('M11.500 29q-3-24 20.500-25 23 1 20.500 23-3-8-8-11-9 7-25 5-5 2-8 8z', t[0]) + l('M22 10q7-4 15-1', 2.4, t[1]),
    dai: (t) => p('M11 34q-4-29 21-30 25 1 21 30-1-9-5-13-4 2-8-1-4 3-8 0-4 3-8 0-4 3-8 1-4 4-5 13z', t[0]) + l('M18 14q6-6 13-6', 2.6, t[1]),
  };

  // ── Quần áo: { than, tay (tay áo), chan(da) } ──
  const tay = (x, c, da) => (x < 32 ? p('M20.500 50q-6 2-8 12l5 2.500q1.500-6 5-9z', c) + e(13.800, 65, 3.2, 3.3, da, 1.3) : p('M43.500 50q6 2 8 12l-5 2.500q-1.500-6-5-9z', c) + e(50.200, 65, 3.2, 3.3, da, 1.3));
  const tayNgan = (x, c, da) => (x < 32 ? p('M17.500 57l-4.500 5q-1.500 4 1.500 5t5-3l2-5z', da, 1.3) + p('M20.500 50q-5 1-7 8l6.500 3 3-5z', c) : p('M46.500 57l4.500 5q1.500 4-1.500 5t-5-3l-2-5z', da, 1.3) + p('M43.500 50q5 1 7 8l-6.500 3-3-5z', c));
  const giay = (x, c) => p(x < 32 ? 'M22.500 92h8.500v5H20.500q-.5-4.500 2-5z' : 'M33 92h8.500q2.500.5 2 5H33z', c, 1.3);
  const chan = (x, c) => p(x < 32 ? 'M24 76h7v17h-7z' : 'M33 76h7v17h-7z', c, 1.3);
  const quan = (x, c) => p(x < 32 ? 'M22 72h10v20h-8.500z' : 'M32 72h10l-1.500 20H32z', c, 1.4);
  const ao = (c) => p('M21 49q11-4 22 0l1.500 24.500q-12.500 2-25 0z', c);
  const khan = f('M27 49l5 5 5-5z', '#d63a2f') + p('M26 48.500l6 6.500 6-6.500z', '#d63a2f', 1.2) + p('M31 54l-3 7.500 4-3 4 3-3-7.500z', '#b92c22', 1.1);
  const daiTa = (c, c2, c3) => ({ th: p('M21.500 49q10.500-3.500 21 0l.5 17 4.500 24q-15.500 3-31 0l4.500-24z', c) + l('M22 66q2 10 1.500 23M42 66q-2 10-1.500 23', 1, c3) + p('M27.500 49.500q4.500-4 9 0l-1 1.500h-7z', c, 1.1) + l('M34 51q6 3 8.500 11', 1, c3), ty: (x, d) => tay(x, c, d), ch: (x) => quan(x, c2) });
  const AO = {
    dongphuc: { th: ao('#fff') + f('M37 49q5 .5 6 1l1.200 23-6.200.800z', '#dfe7ee') + l('M32 60v13', .9, '#b9c4ce') + p('M35.500 60h5.500v5h-5.500z', '#fff', .9) + khan, ty: (x, d) => tayNgan(x, '#fff', d), ch: (x, d) => chan(x, d) + p(x < 32 ? 'M20 72h12v10h-11z' : 'M32 72h12l-1 10H32z', '#22406f', 1.4) },
    vay: { th: p('M21 49q11-4 22 0l1 18H20z', '#fff') + f('M37 49q5 .5 6 1l.7 17h-5.700z', '#dfe7ee') + khan + p('M20.500 66.500h23l5 15q-16.500 4-33 0z', '#22406f') + l('M25 68l-2.500 14M32 68v15M39 68l2.500 14', 1, '#14294a'), ty: (x, d) => tayNgan(x, '#fff', d), ch: (x, d) => chan(x, d) },
    theduc: { th: ao('#2f7fc4') + p('M28 48l4 6 4-6z', '#fff', 1.1) + l('M32 54v19', 1.1, '#174a78'), ty: (x, d) => tay(x, '#2f7fc4', d) + l(x < 32 ? 'M18.500 52q-3 4-4 9' : 'M45.500 52q3 4 4 9', 1.5, '#fff'), ch: (x) => quan(x, '#1f5a90') + l(x < 32 ? 'M24.500 75l.8 16' : 'M39.500 75l-.8 16', 1.4, '#fff') },
    daban: { th: ao('#fff') + f('M24 48.500h4l-.5 25.500h-4.500zM32 47.500h4.500l.5 26.500h-5zM41 48.500l2 .5 1.500 24.500h-3z', '#2f9457') + p('M28 48q4 5 8 0', 'none', 1.2), ty: (x, d) => tayNgan(x, '#2f9457', d), ch: (x, d) => chan(x, d) + p(x < 32 ? 'M20 72h12v10h-11.500z' : 'M32 72h12l-.5 10H32z', '#1d2733', 1.4) + f(x < 32 ? 'M24.600 86h5.800v6h-5.800z' : 'M33.600 86h5.800v6h-5.800z', '#2f9457') },
    codo: { th: ao('#d9352b') + SAO(32, 62, 6.5), ty: (x, d) => tayNgan(x, '#d9352b', d), ch: (x, d) => chan(x, d) + p(x < 32 ? 'M20 72h12v10h-11.500z' : 'M32 72h12l-.5 10H32z', '#3a4756', 1.4) },
    baba: { th: ao('#7a4a35') + p('M28 48l4 7 4-7z', '#f1e3cf', 1) + l('M32 55v18', 1.1) + f('M31 58h2v2h-2zM31 64h2v2h-2z', '#e8c98f'), ty: (x, d) => tay(x, '#7a4a35', d), ch: (x) => quan(x, '#2c2725') },
    hoodie: { th: p('M18 49q14-9 28 0-5 6-14 6t-14-6z', '#8a97a5') + ao('#a9b5c1') + p('M25 64h14l2 7H23z', '#97a4b1', 1.1) + l('M29 53v6M35 53v6', 1.2, '#fff'), ty: (x, d) => tay(x, '#a9b5c1', d), ch: (x) => quan(x, '#3f6ea3') },
    aodai: daiTa('#fdfdfb', '#fdfdfb', '#c3ccd4'),
    aodaido: daiTa('#cf3329', '#f6efe2', '#8f1f18'),
  };
  AO.aodaido.th += e(28, 72, 2.4, 2.4, '#ffd23f', 0) + e(36, 80, 2.4, 2.4, '#ffd23f', 0) + e(27, 84, 1.8, 1.8, '#ffd23f', 0);
  // 26/12/2026: đồ lễ hội và đồ kiểu phim hoạt hình anime (tự vẽ, không theo nhân vật có bản quyền)
  const quanNgan = (x, d, c) => chan(x, d) + p(x < 32 ? 'M20 72h12v10h-11.500z' : 'M32 72h12l-.5 10H32z', c, 1.4);
  const ong = (x, c, d, vien) => tay(x, c, d) + (vien ? p(x < 32 ? 'M12.400 60.600l5.400 2.500-1 2.400-5.400-2.400z' : 'M51.600 60.600l-5.400 2.500 1 2.400 5.400-2.400z', vien, 1) : '');
  AO.thuythu = { th: ao('#fff') + p('M23.500 48.500q8.500-3 17 0L32 59z', '#22365c', 1.2) + l('M25.500 49.500L32 56.500l6.500-7', .9, '#fff') + p('M28 58.500l4 2 4-2v4l-4-2-4 2z', '#d63a2f', 1) + e(32, 60.500, 1.4, 1.4, '#b92c22', .8), ty: (x, d) => tayNgan(x, '#fff', d), ch: (x, d) => quanNgan(x, d, '#22365c') };
  AO.vest = { th: ao('#283a5e') + p('M27.500 48.500L32 60l4.500-11.500q-4.500-1.500-9 0z', '#fff', 1) + p('M31 50.500h2l1 8.500-2 2.200-2-2.200z', '#b8323a', .9) + l('M27.500 48.500L30 62M36.500 48.500L34 62', 1, '#1b2944') + e(32, 65, 1, 1, '#d8c48a', 0) + e(32, 69, 1, 1, '#d8c48a', 0) + f('M37.500 54h3.500v3h-3.500z', '#d8c48a'), ty: (x, d) => tay(x, '#283a5e', d), ch: (x) => quan(x, '#4a4e58') };
  AO.yukata = daiTa('#2d4a7a', '#27406a', '#1c3256');
  AO.yukata.th += l('M27.500 49.500L36 64M36.500 49.500L30 58', 1.4, '#e8e4da') + p('M20.800 62h22.400l.3 5H20.500z', '#e0a33a', 1.1) + [[26, 54], [38, 57], [24, 74], [37, 80], [30, 86], [41, 70]].map(([x, y], k) => e(x, y, 1.6, 1.6, k % 3 ? '#f2efe6' : '#e9a3b8', 0)).join('');
  AO.lan = { th: ao('#c8281e') + p('M20 60h24l.4 4H19.600z', '#f2c230', 1) + f('M19.500 70.500h25l.4 3h-25.800z', '#f2c230') + l('M21 73.500v2M24 73.500v2M27 73.500v2M30 73.500v2M33 73.500v2M36 73.500v2M39 73.500v2M42 73.500v2', 1, '#d9a21e') + SAO(32, 55, 3.4), ty: (x, d) => ong(x, '#c8281e', d, '#f2c230'), ch: (x) => quan(x, '#c8281e') + l(x < 32 ? 'M23.500 74l.8 17' : 'M40.500 74l-.8 17', 1.6, '#f2c230') };
  AO.noel = { th: ao('#c8281e') + p('M19.400 69h25.200l.4 5q-13 2-26 0z', '#f4f1ea', 1.1) + f('M20 62h24v3H20z', '#1d1a1a') + p('M29.500 61.300h5v4.400h-5z', '#e0b23a', .9) + p('M27 48.500q5 3 10 0l-.6 2.500q-4.400 2-8.800 0z', '#f4f1ea', 1) + f('M31.200 51h1.600v10h-1.600z', '#f4f1ea'), ty: (x, d) => ong(x, '#c8281e', d, '#f4f1ea'), ch: (x) => quan(x, '#c8281e') };
  AO.ninja = { th: ao('#2a2f3d') + l('M27 49L36 62M37 49L30 57', 1.4, '#3c4356') + p('M20 63h24l.3 4H19.700z', '#b8323a', 1) + p('M23 66l-2 9 3 .5 1.500-9z', '#b8323a', .9) + p('M25 48q7 4 14 0l.5 3q-7.500 4-15 0z', '#b8323a', 1), ty: (x, d) => ong(x, '#2a2f3d', d, '#3c4356'), ch: (x) => quan(x, '#2a2f3d') + l(x < 32 ? 'M23.500 82h8M23.500 85h8M24 88h7.500' : 'M32.500 82h8M32.500 85h8M32.500 88h7.500', 1, '#3c4356') };
  AO.phep = { th: p('M19 49q13-5 26 0l7 40q-20 4-40 0z', '#4b3a8c') + f('M12.400 86.500q19.600 4 39.200 0l.4 2.500q-20 4-40 0z', '#f2c230') + ao('#3d3566') + e(26, 49.500, 1.5, 1.5, '#f2c230', .8) + e(38, 49.500, 1.5, 1.5, '#f2c230', .8) + SAO(32, 60, 3.6), ty: (x, d) => tay(x, '#3d3566', d), ch: (x) => quan(x, '#2a2540') };

  // ── Đội đầu: [phần sau, phần trước] ──
  const DAU = {
    bang: ['', p('M11.800 21q20-9 40.400 0l-.6 5.500q-19.500-8-39.200 0z', '#d63a2f', 1.3) + p('M51 22q7 1 8 9l-4-1-1 8q-4-6-4-13z', '#b92c22', 1.2)],
    luoi: ['', p('M11 23Q10 3 32 2.500 54 3 53 23q-20-7-42 0z', '#2d3a48') + p('M9 23q22-9 46-1 4 4 2 6-24-9-49 0-2-2 1-5z', '#3f5163') + l('M32 3v12', 1, '#55687b') + e(32, 3, 1.8, 1.3, '#55687b', 1)],
    tai: ['', p('M14 19q2-16 18-16t18 16z', '#d8c69b') + p('M14 18q18-5 36 0 10 5 9 10-8 3-11-1-5 4-10 1-6 3-12 0-5 3-10-1-4 4-11 1-1-5 9-10z', '#c7b283') + l('M20 12q3-4 7-5', 1.8, '#efe2bf')],
    non: ['', p('M4 24L32-4l28 28q-28 7-56 0z', '#e9c987') + l('M11 19.500q21 5 42 0M18 12.500q14 3.500 28 0M25 5.500q7 2 14 0', 1, '#b98f4b') + l('M32-4L20 25M32-4l12 29', .8, '#c9a05c')],
    hoa: ['', [0, 1, 2, 3, 4].map((k) => e(+(47 + 4.4 * Math.cos(k * 1.257)).toFixed(1), +(13 + 4.4 * Math.sin(k * 1.257)).toFixed(1), 3.4, 3.4, '#e9799c', 1)).join('') + e(47, 13, 2.4, 2.4, '#ffd23f', 1)],
    bh: ['', p('M10.500 26Q8 1 32 1t21.500 25q-3-5-8-6-13-3-27 0-5 1-8 6z', '#e8832a') + f('M27 1.800h10l1 16.500q-6-1-12 0z', '#fff') + l('M15 25q0 15 8 20M49 25q0 15-8 20', 1.6, '#2c2725')],
    no: ['', p('M47 13l-9-6q-2 6 0 12zM47 13l9-6q2 6 0 12z', '#e9799c', 1.2) + l('M41 9l3 3.500M53 9l-3 3.500', .9, '#c95479') + e(47, 13, 2.6, 2.6, '#d95a83', 1)],
    len: ['', p('M11 25Q10 2 32 2t21 23q-21-6-42 0z', '#c94a3a') + l('M18 8q-2 8-2 15M25 4q-1 9-1 18M32 3v19M39 4q1 9 1 18M46 8q2 8 2 15', 1, '#a63a2d') + p('M10 22q22-7 44 0l-.6 6q-21.500-7-42.800 0z', '#e6dccb', 1.2) + e(32, 1, 5.5, 5, '#f4efe4', 1.2)],
    noel: ['', p('M12 22q2-18 22-18 12 0 20 12l-3 3q-6-7-12-8 2 6 0 11z', '#c8281e') + p('M10 21q22-7 44 0l-.6 6q-21.500-7-42.800 0z', '#f4f1ea', 1.2) + e(53, 16.500, 4, 4, '#f4f1ea', 1.1)],
    meo: ['', l('M12 24Q11 4 32 4t20 20', 2.4) + p('M14.500 15l1-13 9.500 8z', '#2b2320', 1.2) + p('M49.500 15l-1-13-9.500 8z', '#2b2320', 1.2) + f('M16.600 12l.6-6.800 5 4.200zM47.400 12l-.6-6.800-5 4.200z', '#e9a3b8')],
    vm: ['', p('M18 13l1.500-10 5.500 6 7-8 7 8 5.500-6 1.500 10q-14-3-28 0z', '#e0b23a', 1.2) + e(32, 9.500, 1.800, 1.800, '#c8281e', .8) + e(19.500, 3, 1.2, 1.2, '#f6e6a0', 0) + e(32, 1, 1.2, 1.2, '#f6e6a0', 0) + e(44.500, 3, 1.2, 1.2, '#f6e6a0', 0)],
    phuthuy: ['', p('M20 17L30-14q6 1 4 5l10 26z', '#3d3566') + f('M20.600 15.200q11.400-2.800 22.700-.4l.9 2.600q-12-2.600-24.400 0z', '#e0b23a') + p('M1 21q31-9 62 0-31 7-62 0z', '#2f2850', 1.3)],
    nghe: ['', l('M11 29Q8-1 32-1t21 30', 4.6) + l('M11 29Q8-1 32-1t21 30', 2.2, '#7fb4dc') + p('M8 24q-4 6 0 13l5 1V23zM56 24q4 6 0 13l-5 1V23z', '#2f7fc4', 1.4)],
  };
  const MAT = { tim: p('M24.500 36l-7-7q-3-4 0-6.500 3-2 7 1.500 4-3.500 7-1.500 3 2.500 0 6.500zM39.500 36l-7-7q-3-4 0-6.500 3-2 7 1.500 4-3.500 7-1.500 3 2.500 0 6.500z', '#e0577a', 1.3) + l('M31.500 28.500h1M17.500 27l-4-1M46.500 27l4-1', 1.4) + l('M20 25q2-1 3 .5M35 25q2-1 3 .5', 1, '#f7b6c6'), kinh: `<g fill="#ffffff55" ${o(1.5)}><circle cx="24.500" cy="30" r="5.800"/><circle cx="39.500" cy="30" r="5.800"/></g>` + l('M30.300 29.500q1.700-1 3.400 0M18.700 29l-5-1.500M45.300 29l5-1.500', 1.4), ram: p('M17.500 26.500h29v3q-1 6-6.500 6-5 0-6.500-6h-3q-1.500 6-6.500 6-5.500 0-6.500-6z', '#20262d', 1.3) + l('M21 28.500l3 4M36 28.500l3 4', 1.4, '#6d7b88') };
  // Đồ cầm ở tay phải của hình (gốc bàn tay 50.2, 65)
  const TAY = {
    sach: p('M44 58l13-3 3 14-13 3z', '#c8402f', 1.4) + l('M47.500 58l3 13', 1, '#8f1f18') + f('M51 60l5-1.200.6 2.800-5 1.200z', '#fff'),
    bmi: p('M42 66q-2-6 5-8l11-5q6-1 6 4 0 4-5 6l-11 5q-5 1-6-2z', '#dd9a4b', 1.4) + l('M48 60l3 4M53 57.500l3 4', 1.4, '#a8662a') + p('M42 66q0-4 5-7l4 8q-8 3-9-1z', '#f4efe4', 1.1),
    bong: l('M50 70L56 50', 2, '#b98f4b') + p('M50 48q-6-1-4-6-4-6 3-8 1-6 8-5 6-3 8 3 5 2 3 7 2 6-4 7-2 5-8 4-5 1-6-2z', '#9bd4ec', 1.4) + l('M54 35q4-2 6 1M52 42q4 3 8 0', 1.3, '#5fa9cc'),
    cc: l('M50 72L55 45', 2.2) + l('M50 72L55 45', 1, '#e8c98f') + p('M55 45q-1-10 7-11 0 8-7 11z', '#d63a2f', 1.2) + p('M55 45q10-1 11 7-8 0-11-7z', '#ffd23f', 1.2) + p('M55 45q1 10-7 11 0-8 7-11z', '#2f7fc4', 1.2) + p('M55 45q-10 1-11-7 8 0 11 7z', '#2f9457', 1.2) + e(55, 45, 1.5, 1.5, '#fff', 1),
    co: l('M50 74L54 40', 2.2) + l('M50 74L54 40', 1, '#e8c98f') + p('M54 40q5-3 9 0t8-1l-1 12q-4 2-8 0t-9 1z', '#da251d', 1.2) + SAO(62, 46, 3.8),
    banh: e(51, 70, 7.5, 7.5, '#fff', 1.4) + f('M51 66l4 3-1.500 4.500h-5L47 69zM44 67l2-3.500-2 1zM57 64l1.500 4-.5-3zM47 77l3 .5-2-1.500z', '#2c2725') + e(50.200, 64, 3.2, 2.6, 'none', 0),
    bohoa: p('M46 72l3-16h8l1 16z', '#f2e6cc', 1.3) + l('M51 57l-2-8M53 57v-9M55 57l2-8', 1.3, '#3b8156') + e(48.500, 47, 4, 4, '#e0577a', 1.1) + e(53, 45, 4, 4, '#ffd23f', 1.1) + e(57.500, 47.500, 4, 4, '#e9799c', 1.1) + e(53, 50, 3.4, 3.4, '#f4efe4', 1) + l('M47 63h10', 1.6, '#d63a2f'),
    vot: l('M50 74L54 56', 3) + l('M50 74L54 56', 1.6, '#2f6f9e') + e(56.500, 45, 6.500, 9.500, '#ffffff38', 1.6) + l('M52 41h9M51 45h11M52 49h9M54 37v16M56.500 36v18M59 37v16', .5, '#8a949a') + l('M56.500 35.500a6.500 9.500 0 1 0 .1 0', 1.4, '#d63a2f'),
    quat: p('M50 66l-9-13q9-7 18 0z', '#d3bb84', 1.3) + l('M50 66l-5-12M50 66l0-14M50 66l5-12', .8, '#9a7a48') + l('M50 66l1 6', 2, '#9a7a48'),
    longden: l('M50 74L54 44', 2.2) + l('M50 74L54 44', 1, '#e8c98f') + SAO(55, 38, 8).replace('fill="#ffd23f"', `fill="#d8342a" ${o(1.1)}`) + e(55, 38.500, 2, 2, '#ffd23f', 0) + l('M51 44l-1 6M59 44l1 6', 1.2, '#f2c230'),
    lixi: p('M45 59l9.500-2.200 2.400 12.400-9.500 2.200z', '#c8281e', 1.3) + f('M49 61.500l3-.7.7 3-3 .7z', '#e0b23a'),
    hopqua: p('M42.500 60h15v12h-15z', '#2f7fc4', 1.3) + f('M48.800 60h2.400v12h-2.400zM42.500 64.800h15v2.400h-15z', '#f2c230') + p('M50 60q-5-5-5 0zM50 60q5-5 5 0z', '#f2c230', 1),
    dua: l('M50 72L57 50', 2.2) + l('M50 72L57 50', 1, '#2b2320') + SAO(57.500, 47.500, 5),
    may: p('M41 57l17-2 2 12-17 2z', '#8fa0b0', 1.4) + f('M43.500 59l13-1.500 1.300 7.800-13 1.500z', '#cfe6f3') + p('M43 69l17-2 3 4-18 2z', '#b8c4cf', 1.3),
  };

  /** Mặt quay nghiêng 3/4 về bên phải: mắt nhỏ hơn, mắt xa hẹp lại, có sống mũi. cui = đang nhìn xuống (đọc sách, chơi dưới đất). */
  const matNghieng = (cui) => {
    const eye = (x, rx) => (cui ? l(`M${x - rx - .6} 32q${rx + .6} 2.200 ${2 * rx + 1.200} 0`, 1.4, '#2a1a12') : f(`M${x - rx - 1.300} 31.200q${rx + 1.300}-4.600 ${2 * rx + 2.600} 0q-${rx + 1.300} 3.200-${2 * rx + 2.600} 0z`, '#f6f1ea') + e(x + .2, 31.100, rx * .95, 2, '#4a2a18', 0) + e(x + .2, 31.100, rx * .46, 1, '#160c07', 0) + e(x + .8, 30.200, rx * .3, .65, '#fff', 0) + l(`M${x - rx - 1.500} 31.400q${rx + 1.500}-5 ${2 * rx + 3}-.3`, 1.300, '#1f140f')) + l(`M${x - 2.600} 25.400q2.600-1.300 5.200-.3`, 1, '#4a3326'); /* 26/12/2026: mắt hạnh nhân tròng tròn như người thật, nét mi mảnh */
    return `<g transform="translate(3.400 ${cui ? 2.4 : .6})"><g class="bn-mat">${eye(24.500, 2.2)}${eye(39.600, 1.800)}</g>${l('M34 31.500q2.600 2.600-.4 3.400', 1.1, '#a8683f')}`
      + `<g opacity=".4">${e(19.500, 36.500, 2.8, 1.5, '#ee8f85', 0)}${e(43.500, 36.500, 2, 1.4, '#ee8f85', 0)}</g><g class="np-mouth np-mouth-smile">${f('M29.400 39.300q3-1.200 6.200-.4q-2.600 2.800-6.200.4z', '#e07a7e') + l('M29.400 39.400q3.200 1.900 6.200-.3', .9, '#8a3a32')}</g></g>`;
  };
  const mat = (vui) => {
    const eye = (x, s) => f(`M${x - 3.600} 31.200q3.600-5 7.200 0q-3.600 3.400-7.200 0z`, '#f6f1ea') + e(x, 31.100, 2.200, 2.050, '#4a2a18', 0) + e(x, 32.300, 1.400, .700, '#7a4a2a', 0) + e(x, 31.100, 1.050, 1.050, '#160c07', 0) + e(x + .800, 30.200, .700, .700, '#fff', 0) + e(x - .800, 32.100, .320, .320, '#fff', 0) + l(`M${x - 3.900} 31.500q3.900-5.400 7.800-.3`, 1.400, '#1f140f') + l(`M${x - 2.200} 33.300q2.200 1 4.400 0`, .5, '#8a5a48') + l(`M${x - 3.200 * s} ${25.200}q${3 * s}-1.400 ${6 * s}-.2`, 1.100, '#3a2618'); /* 26/12/2026: mắt người thật mà dễ thương như người 3D: hạnh nhân, tròng tròn nâu đen, mi trên che nhẹ đỉnh tròng, nét mi mảnh, lông mày nâu mềm */
    return (vui ? l('M21.500 31q3-4 6 0M36.500 31q3-4 6 0', 1.8) + l('M21 24.800q3-2 6.500-.3M43 24.800q-3-2-6.500-.3', 1.5) : `<g class="bn-mat">${eye(24.5, 1)}${eye(39.5, -1)}</g>`)
      + e(18.500, 36.500, 2.8, 1.6, '#ee8f85', 0).replace('/>', ' opacity=".55"/>') + e(45.500, 36.500, 2.8, 1.6, '#ee8f85', 0).replace('/>', ' opacity=".55"/>')
      + `<g class="np-mouth np-mouth-smile">${vui ? p('M27.500 38q4.500 1.500 9 0-.5 6-4.500 6t-4.500-6z', '#a63a30', 1.2) : f('M28.300 39.200q1.900-1 3.700-.3q1.800-.7 3.700.3q-1.800 2.700-3.700 2.700t-3.700-2.700z', '#e07a7e') + l('M28.300 39.300q3.700 2 7.400 0', .9, '#8a3a32')}</g>`
      + `<g class="np-mouth np-mouth-o">${p('M29 38.500q3-2 6 0 .5 5-3 5t-3-5z', '#9b2d24', 1.2)}</g><g class="np-tears">${f('M20 35q-2.500 5 0 6.500 2.500-1.500 0-6.500zM44 35q-2.500 5 0 6.500 2.500-1.500 0-6.500z', '#6ec3ff')}</g>`;
  };
  // ── Khối (tuỳ chọn, chỉ Sân trường và Tủ đồ bật): ánh sáng từ trên-trái → mặt phải của đầu, thân, tay, chân phải tối hơn,
  //    bóng cằm hắt xuống cổ áo, vệt sáng mép trái thân và trán. Mảng phẳng trong suốt, không gradient. ──
  const BONG = '#3a2a1e', TOI = (a) => BONG + a;
  const KHOI = {
    dau: f('M44 12q9 5 8.300 16 0 13-12.300 18 9-7 9.300-18 0-9-5.300-16z', TOI('1c')),
    tran: e(21.500, 20.500, 4.600, 2.200, '#ffffff40', 0),
    than: f('M37.500 50.500q4.500 1 5.500 1.800l1.300 20.700q-3 .6-6.300.9z', TOI('22')) + f('M24.500 49.500q7.500 4.500 15 0l.8 2.200q-8.300 4.600-16.600 0z', TOI('2a')) + l('M22.600 53q-.8 9 .2 18', 1.6, '#ffffff59'),
    tayR: f('M44.500 51.500q4.500 2 6 9.500l-2.600 1.300q-1.200-4.300-3.700-6.800z', TOI('24')),
    chanR: f('M36.500 73h5.200l-1.300 19.500h-3.900z', TOI('20')),
  };
  function dau(L, vui, khoi, th) {
    const d = DA[L.da], t = TOC[L.toc], hop = DAU[L.dau] || ['', ''], trum = ['luoi', 'tai', 'non', 'bh', 'len', 'noel', 'phuthuy'].includes(L.dau);
    // Đội mũ: cắt phần tóc chĩa lên khỏi mũ
    const mai = trum ? (['bob', 'bim', 'dai', 'duoi'].includes(L.toc) ? p('M11 34q-3-12 2-18h38q5 6 2 18l-4-9q-7 2-17-2-10 4-17 2z', t[0]) : p('M12 30q-2-8 1-13h38q3 5 1 13l-4-6q-16 3-32 0z', t[0])) : MAI[L.toc](t);
    if (th) {
      // quay nghiêng: chỉ thấy tai bên gần, má bên xa tối hơn
      return `<g class="np-head${th.lat ? ' bn-truoc' : ''}">${p('M12 27q0-18 20-18t20 18q.6 11-5 16-6 4.600-13 4.200Q12 46 12 27z', d[0])}${f('M50 32q0 13-17 14.200 19 0 18.200-18.200z', d[1])}${khoi ? KHOI.tran : ''}${matNghieng(th.cui)}${e(13.500, 32, 3.1, 4.2, d[0], 1.2)}${l('M12.600 30.500q2 1 1.200 3', .9, d[1])}${mai}${khoi ? KHOI.dau : ''}${L.mat !== 'khong' ? `<g transform="translate(3.400 .8)">${MAT[L.mat]}</g>` : ''}${hop[1]}</g>`;
    }
    return `<g class="np-head">${e(11.500, 31, 3.2, 4.2, d[0], 1.3)}${e(52.500, 31, 3.2, 4.2, d[0], 1.3)}${khoi ? e(52.500, 31, 3.2, 4.2, TOI('22'), 0) : ''}${p('M12 27q0-18 20-18t20 18q0 9-6 14.500-6 5.500-14 5.500t-14-5.500Q12 36 12 27z', d[0])}${f('M50 32q0 13-17 14.200 19 0 18.200-18.200z', d[1])}${khoi ? KHOI.tran : ''}${mat(vui)}${mai}${khoi ? KHOI.dau : ''}${MAT[L.mat] || ''}${hop[1]}</g>`;
  }
  // ── Nhìn từ sau lưng: gáy phủ kín tóc, khăn quàng thành một tam giác đỏ trên lưng ──
  const MAU_LUNG = { dongphuc: '#fff', vay: '#fff', theduc: '#2f7fc4', daban: '#fff', codo: '#d9352b', baba: '#7a4a35', hoodie: '#a9b5c1', aodai: '#fdfdfb', aodaido: '#cf3329', thuythu: '#fff', vest: '#283a5e', yukata: '#2d4a7a', lan: '#c8281e', noel: '#c8281e', ninja: '#2a2f3d', phep: '#4b3a8c' };
  function dauSau(L) {
    const t = TOC[L.toc], d = DA[L.da], s = SAU[L.toc], hop = DAU[L.dau] || ['', ''];
    return `<g class="np-head bn-sau">${e(11.500, 31, 3, 4.200, d[0], 1.3)}${e(52.500, 31, 3, 4.200, d[0], 1.3)}${f('M26 40h12v8H26z', d[1])}${p('M11.500 30Q8 4 32 3.500 56 4 52.500 30q-1 11-9 13.500-5-2-11.500 0-6.500-2-11.500 0-8-2.500-9-13.500z', t[0])}${l('M22 12q-5 6-5 15M32 10v10M42 12q5 6 5 15', 1.5, t[1])}${s ? s(t) : ''}${hop[1]}</g>`;
  }
  const lung = (L, cap) => `<g class="bn-sau">${f('M22.500 49.500q9.500-3.200 19 0l1 16.800h-21z', MAU_LUNG[L.ao])}${['dongphuc', 'vay'].includes(L.ao) ? p('M23.500 49q8.500-3 17 0L32 59z', '#d63a2f', 1.1) : l('M32 52v13', 1, '#0002')}${cap ? CAP : ''}</g>`;
  const CAP = p('M22 53q10-3 20 0l1.500 19q-11.500 2.500-23 0z', '#2f6f9e', 1.4) + p('M23.500 62h17v8h-17z', '#3d86b8', 1.1) + l('M27 53v9M37 53v9', 1.6, '#e2a42c');
  const QUAI = l('M25.500 49.500q-2 8-.6 16M38.500 49.500q2 8 .6 16', 2.4, '#2f6f9e'); // quai cặp trước ngực
  /** Chân khi ngồi: gối gập ra trước; h = chiều cao đầu gối (ngồi xổm gối cao ngang bụng, vẽ đè lên thân; ngồi ghế 18). */
  function chanNgoi(L, h) {
    const d = DA[L.da][0], q = { dongphuc: '#22406f', vay: '#22406f', theduc: '#1f5a90', baba: '#2c2725', hoodie: '#3f6ea3', aodai: '#fdfdfb', aodaido: '#f6efe2', thuythu: '#22365c', vest: '#4a4e58', yukata: '#27406a', lan: '#c8281e', noel: '#c8281e', ninja: '#2a2f3d', phep: '#2a2540' }[L.ao] || '#1d2733', y = 104 - h;
    const mot = (x, k) => p(`M${x - 4} ${y}h8l-.6 ${h - 4}h-6.800z`, d, 1.2) + p(`M${x - 5} ${y - 10}q5-4 10 0l.8 10q-5.800 3.600-11.600 0z`, q, 1.3) + p(`M${x - 4.500} 99.500h${9 + k}q1.500 4.500-.5 4.500h-${9 + k}q-1-2.500.5-4.500z`, '#8a5a3a', 1.2);
    return mot(23, 0) + mot(40, 1.5);
  }
  const SACH_MO = p('M32 63q-7-4-15-2v13q8-2 15 2 7-4 15-2V61q-8-2-15 2z', '#fffdf6', 1.2) + l('M32 63v13M20 65.500q5-.6 9 1M20 69q5-.6 9 1M44 65.500q-5-.6-9 1M44 69q-5-.6-9 1', .8, '#9aa3a8') + p('M17 61l-1.600 14q9-1.600 16.600 2.600 7.600-4.200 16.600-2.600L47 61', 'none', 1.4);
  /** Tay buông dọc thân như người thật (dáng đứng): vai, ống tay ngắn hoặc dài, cẳng tay, bàn tay ngang giữa đùi. Tay phải là ảnh lật của tay trái. */
  const TAY_DAI = { theduc: 1, hoodie: 1, aodai: 1, aodaido: 1, baba: 1, vest: 1, yukata: 1, lan: 1, noel: 1, ninja: 1, phep: 1 };
  function tayThat(L, phai) {
    const A = AO[L.ao], da = DA[L.da][0], m = /fill="(#[0-9a-fA-F]+)"/.exec(A.ty(20, da)), c = m ? m[1] : '#fff', dai = TAY_DAI[L.ao];
    const v = dai ? p('M21.500 49q-5.500 1-6.800 6.500l-1.200 8.500.6 10.500h5.400l-.4-10 1.600-7.800z', c) + (L.ao === 'theduc' ? l('M16.200 55l-1.300 9 .4 9.500', 1.3, '#fff') : '') + l('M14.400 73.600h5', 1.1, '#0003')
      : p('M15 58.500l5.400.8-1.300 7.200.5 9.200h-4.700l-.7-9.400z', da, 1.1) + p('M21.500 49q-5.500 1-6.800 6.500l-.6 3.600 6.400 1 1.200-5.300z', c);
    const h = v + e(17.300, 78, 2.500, 3.200, da, 1.1) + l('M16.200 77.500q.5 2 1.800 2', .7, '#0003');
    return phai ? `<g transform="translate(64 0) scale(-1 1)">${h}</g>` : h;
  }
  // Tỉ lệ chibi của học sinh trong tranh sân trường: đầu (thu từ hình gốc), thân, chân (kéo dài từ hình gốc), cằm đặt ở y
  const DAU_TI = .68, THAN_TI = 1.10, CHAN_TI = 1.30, CO_Y = 43.2; /* 26/12/2026: dáng thiếu niên anime như người 3D (trước chibi .8 / 1.04 / 1.14 / 45.5) */
  function nguoiThat(L, opt) {
    const ngoi = opt.dang === 'xom' || opt.dang === 'ngoi', xom = opt.dang === 'xom', h = xom ? 17 : 18, xuong = xom ? 21 : ngoi ? 104 - h - 74 : 0, cui = ngoi || opt.doc;
    const A = AO[L.ao], d = DA[L.da][0], g = ['aodai', 'aodaido', 'baba'].includes(L.ao) ? '#7a4a35' : L.ao === 'theduc' || L.ao === 'daban' ? '#f4f4f1' : L.ao === 'vay' ? '#2c2725' : '#8a5a3a', k = KHOI, s = SAU[L.toc];
    const chanD = (ten, x, them) => `<g transform="translate(0 72) scale(1 ${CHAN_TI}) translate(0 -72)"><g class="leg ${ten}">${A.ch(x, d)}${them}${giay(x, g)}</g></g>`;
    const dauO = (v) => `<g transform="translate(32 ${CO_Y}) ${cui ? 'rotate(5) ' : ''}scale(${DAU_TI}) translate(-32 -47)">${v}</g>`; /* anime (26/12/2026): đầu thon nhỏ, cổ thanh, khớp người 3D */
    const thang = !cui && !xom, cam = TAY[L.tay] || '';
    const than_ = `<g class="arm arm-l">${thang ? tayThat(L) : A.ty(20, d)}</g>${f('M28 43h8v7h-8z', DA[L.da][1])}${A.th}${k.than}${opt.cap ? `<g class="bn-truoc">${QUAI}</g>` : ''}${opt.lat ? lung(L, opt.cap) : ''}${opt.doc ? SACH_MO : ''}<g class="arm arm-r">${thang ? tayThat(L, true) + (cam ? `<g transform="translate(-3.500 13)">${cam}</g>` : '') : A.ty(40, d) + k.tayR + (opt.doc ? '' : cam)}</g>`;
    const v = (xom ? '' : ngoi ? chanNgoi(L, h) : chanD('leg-l', 20, '') + chanD('leg-r', 40, k.chanR))
      + `<g transform="translate(0 ${xuong})">${s ? dauO(`<g class="bn-truoc">${s(TOC[L.toc])}</g>`) : ''}<g transform="translate(0 72) scale(1 ${THAN_TI}) translate(0 -72)">${than_}</g>${dauO(dau(L, false, true, { cui, lat: opt.lat }) + (opt.lat ? dauSau(L) : ''))}</g>` + (xom ? chanNgoi(L, h) : '');
    return `<svg class="np-kid bn bn-that" viewBox="0 8 64 104" aria-hidden="true" focusable="false"><g class="np-kid-body"><g class="np-pose np-pose-stand">${manh(v)}</g></g></svg>`;
  }
  /** Viền mảnh, màu nâu ấm: người hoà vào cảnh, không như hình dán. */
  const manh = (v) => v.replace(/stroke="#3a2a1e" stroke-width="([\d.]+)"/g, (m, w) => `stroke="#5b4030" stroke-width="${(w * .68).toFixed(2)}"`);
  function than(L, khoi) {
    const A = AO[L.ao], d = DA[L.da][0], g = ['aodai', 'aodaido', 'baba'].includes(L.ao) ? '#7a4a35' : L.ao === 'theduc' || L.ao === 'daban' ? '#f4f4f1' : L.ao === 'vay' ? '#2c2725' : '#8a5a3a';
    const k = khoi ? KHOI : {};
    return `<g class="leg leg-l">${A.ch(20, d)}${giay(20, g)}</g><g class="leg leg-r">${A.ch(40, d)}${k.chanR || ''}${giay(40, g)}</g><g class="arm arm-l">${A.ty(20, d)}</g>${f('M28 44h8v6h-8z', DA[L.da][1])}${A.th}${k.than || ''}<g class="arm arm-r">${A.ty(40, d)}${k.tayR || ''}${TAY[L.tay] || ''}</g>`;
  }
  function svg(look, opt) {
    const L = C.norm(look), s = SAU[L.toc];
    if (opt && opt.that) return nguoiThat(L, opt);
    const khoi = !!(opt && opt.khoi);
    return `<svg class="np-kid bn" viewBox="0 0 64 104" aria-hidden="true" focusable="false"><g class="np-kid-body"><g class="np-pose np-pose-stand">${s ? s(TOC[L.toc]) : ''}${than(L, khoi)}${dau(L, opt && opt.vui, khoi)}</g></g></svg>`;
  }
  function head(look) {
    const L = C.norm(look), s = SAU[L.toc];
    return `<svg class="bn-dau" viewBox="2 -6 60 60" aria-hidden="true" focusable="false">${s ? s(TOC[L.toc]) : ''}${dau(L)}</svg>`;
  }
  // ── Người lớn trong trường (thầy cô, bác bảo vệ, cô căn-tin): khung 64×132, đầu dùng chung với học sinh nhưng nhỏ hơn so với thân ──
  const LON = {
    tpt: { toc: 'duoi', da: 'b', ao: '#fff', bong: '#dfe7ee', duoi: 'vay', q: '#22406f', khan: 1 },
    chunhiem: { toc: 'dai', da: 'a', ao: '#9cc3e6', bong: '#7fa9d0', duoi: 'aodai', q: '#fdfdfb' },
    tin: { toc: 're', da: 'b', mat: 'kinh', ao: '#cfe3f2', bong: '#aecbe0', duoi: 'quan', q: '#33404d', cam: 'may' },
    thuthu: { toc: 'bob', da: 'a', mat: 'kinh', ao: '#4f8a5b', bong: '#3d7048', duoi: 'vay', q: '#6b4a3c', cam: 'sach' },
    tt: { toc: 'ngan', da: 'c', ao: '#fff', bong: '#dfe7ee', duoi: 'quan', q: '#4a3c35', cam: 'co' },
    baove: { toc: 'dinh', da: 'c', dau: 'luoi', ao: '#8c8a5a', bong: '#74724a', duoi: 'quan', q: '#5d5b3c', tui: 1 },
    banhmi: { toc: 'dai', da: 'c', dau: 'non', ao: '#7a4a35', bong: '#633a29', duoi: 'quan', q: '#2c2725' },
    cantin: { toc: 'bob', da: 'b', ao: '#e9a3a8', bong: '#d58990', duoi: 'quan', q: '#3a4756', tapde: 1 },
    laocong: { toc: 'duoi', da: 'c', dau: 'non', ao: '#4f8fa8', bong: '#3f7890', duoi: 'quan', q: '#3a3531', cam: 'choi' },
    phuhuynh: { toc: 'duoi', da: 'b', dau: 'bh', ao: '#d9b6a0', bong: '#c49a82', duoi: 'quan', q: '#33404d' },
    ongba: { toc: 'ngan', da: 'c', bac: 1, ao: '#e8e2d2', bong: '#d2cab6', duoi: 'quan', q: '#4a4540', cam: 'quat' },
  };
  function lon(kieu, khoi) {
    const k = LON[kieu] || LON.tin, d = DA[k.da], t = TOC[k.toc], s = SAU[k.toc], that = khoi === 'that';
    const L = C.norm({ toc: k.toc, da: k.da, mat: k.mat || 'khong', dau: k.dau || 'khong' });
    const nguoi = k.duoi === 'vay'
      ? p('M24 104h6v20h-6zM34 104h6v20h-6z', d[0], 1.3) + p('M18 76h28l4 30q-18 4-36 0z', k.q) + l('M24 78l-3 27M32 78v28M40 78l3 27', 1, '#0003')
      : k.duoi === 'aodai' ? p('M22 100h9v24h-9zM33 100h9l-1 24h-8z', k.q, 1.3)
        : p('M19 76h13l-1 48h-9zM32 76h13l-3 48h-9z', k.q, 1.4) + l('M32 80v12', 1, '#0004');
    const giayL = p('M21 123h10v5H19q0-4 2-5zM33 123h10q3 1 2 5H33z', k.duoi === 'vay' || k.duoi === 'aodai' ? '#7a4a35' : '#2c2725', 1.3);
    const ao = k.duoi === 'aodai'
      ? p('M20 44q12-5 24 0l1 32 5 40q-18 4-36 0l5-40z', k.ao) + l('M20 76q-2 20-4 38M44 76q2 20 4 38', 1, k.bong) + p('M27 44q5-4 10 0l-1 2h-8z', k.ao, 1.1)
      : p('M19 44q13-5 26 0l2 34q-15 3-30 0z', k.ao) + f('M39 44q4 .5 6 1l1.600 32-6 .800z', k.bong) + (k.duoi === 'quan' ? '' : '');
    const tayAo = (x) => (x < 32 ? p('M19 45q-6 3-7 14l-1 17 5.500 1 1.500-15 3-8z', k.ao) : p('M45 45q6 3 7 14l1 17-5.500 1-1.500-15-3-8z', k.ao)) + e(x < 32 ? 13.500 : 50.500, 79, 3.300, 3.400, d[0], 1.3);
    const them = (k.khan ? p('M26 43.500l6 7 6-7z', '#d63a2f', 1.2) + p('M31 50l-3 8 4-3 4 3-3-8z', '#b92c22', 1.1) : '')
      + (k.tapde ? p('M23 58h18l3 30H20z', '#fbfaf5', 1.3) + l('M23 58l-2-12M41 58l2-12', 1.3) + f('M27 66h10v6H27z', '#e6e2d6') : '')
      + (k.tui ? p('M22 52h8v7h-8zM34 52h8v7h-8z', k.bong, 1.1) + f('M36 47h5v2h-5z', '#e8c98f') : '')
      + (k.duoi === 'quan' && !k.tapde ? l('M32 50v26', 1, '#0003') : '');
    const cam = { may: p('M44 70l14-3 3 13-14 3z', '#5a6b7c', 1.4) + f('M46.500 71.500l10-2.200 2 9-10 2.200z', '#9fd6f0'), sach: p('M44 71l13-3 3 14-13 3z', '#c8402f', 1.4) + l('M47.500 71l3 13', 1, '#8f1f18') + f('M51 73l5-1.200.6 2.800-5 1.200z', '#fff'), co: l('M50 86L54 50', 2.2) + l('M50 86L54 50', 1, '#e8c98f') + p('M54 50q5-3 9 0t8-1l-1 12q-4 2-8 0t-9 1z', '#da251d', 1.2) + SAO(62, 56, 3.800),
      // chổi tre cán dài; quạt nan
      choi: l('M53 60L45 108', 2.6) + l('M53 60L45 108', 1.5, '#c9a05c') + p('M43.500 106h5l7 21q-9 3-19 0z', '#a9793f', 1.3) + l('M45 110l-4 16M46.500 110v17M48 110l4 16', .9, '#7a5228'),
      quat: p('M50 78l3-14q-9-4-8-13 10-5 18 2 1 9-6 12l-4 14z', '#e2c88a', 1.2) + l('M54 64l-5-11M54 64v-13M55 64l5-9', .8, '#a8864a') }[k.cam] || '';
    // khối: chân phải, nửa phải thân, tay phải tối hơn; bóng cằm hắt xuống cổ áo; vệt sáng mép trái
    const kc = !khoi ? '' : k.duoi === 'vay' ? f('M36 78h10l3.500 27q-6 1-12 1.200z', TOI('1c')) + f('M34 104h6v20h-6z', TOI('1c')) : k.duoi === 'aodai' ? f('M33 100h9l-1 24h-8z', TOI('1c')) : f('M33 78h11.500l-2.500 46h-8z', TOI('1c'));
    const kt = !khoi ? '' : f('M38.500 45q4.500.5 6.500 1.500l1.800 31.500q-4 .8-7.600 1z', TOI('1e')) + f('M25 44q7 5 14 0l.8 2.400q-7.800 4.600-15.600 0z', TOI('2a')) + l('M20.500 48q-1 14 .3 28', 1.6, '#ffffff4d');
    const ka = !khoi ? '' : f('M46 47q5 3 6 12l1 17-3 .5-1.200-15-2.800-8z', TOI('20'));
    const td = that ? 'translate(9.600 7) scale(.700)' : 'translate(5.400 -1) scale(.83)';
    let hinhDau = that ? dau(L, false, true, {}) : dau(L, false, khoi);
    if (k.bac) hinhDau = hinhDau.split(t[0]).join('#b9b7b0').split(t[1]).join('#d6d4cd'); // tóc bạc
    return (that ? manh : String)(`<svg class="np-kid bn bn-lon" viewBox="0 0 64 132" aria-hidden="true" focusable="false"><g class="np-kid-body">${s ? `<g transform="${td}">${s(t)}</g>` : ''}`
      + `<g class="leg">${nguoi}${kc}${giayL}</g><g class="arm arm-l">${tayAo(20)}</g>${f('M28.500 38h7v7h-7z', d[1])}${ao}${kt}${them}<g class="arm arm-r">${tayAo(44)}${ka}${cam}</g>`
      + `<g transform="${td}">${hinhDau}</g></g></svg>`);
  }
  global.EduArenaBan = { svg, head, lon, LON: Object.keys(LON), KIT: { K, o, p, f, l, e, SAO } };
})(typeof window !== 'undefined' ? window : globalThis);
