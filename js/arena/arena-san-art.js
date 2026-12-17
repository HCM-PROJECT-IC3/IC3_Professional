/* ============================================================
   js/arena/arena-san-art.js — tranh 2 khu của Sân trường: 'cong' (cổng trường, căn-tin) và 'san' (sân trường, 4 phòng chức năng).
   Khung 1280×430, mặt đất từ y=262 trở xuống. SVG tự vẽ, mảng phẳng 2 sắc độ, tường nứt lộ gạch cho giống trường thật.
   Không gradient, không filter, không id. Phần động duy nhất là lá cờ (lớp sn-co), máy đặt giảm chuyển động thì đứng yên.
     EduArenaSanArt.bg('san' | 'cong', mo)   ruột <svg> của khu; mo = { tin: true, ... } phòng đã mở thì cửa hé
     EduArenaSanArt.PHONG                   tâm x, màu nhận diện, tên của từng phòng
     EduArenaSanArt.bg(id, mo, canh)        canh = EduSeason.canh(): trời theo buổi và thời tiết, lá cây theo mùa,
                                            trang trí theo dịp (Tết, Khai giảng, Trung thu, 20/11), tối thì lớp phủ đêm + đèn sáng
     EduArenaSanArt.hat(canh)               lớp hạt HTML phủ lên tranh: mưa, mưa phùn, lá rơi, cánh hoa (CSS chạy vài chục giây rồi dừng)
   ============================================================ */
(function (global) {
  'use strict';
  const { K, o, p, f, l, e, SAO } = global.EduArenaBan.KIT;
  const R = (x, y, w, h, c, s, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${r ? ` rx="${r}"` : ''} fill="${c}"${s === 0 ? '' : ' ' + o(s || 2)}/>`;
  const N = (n, fn) => Array.from({ length: n }, (_, k) => fn(k)).join('');
  const chu = (x, y, s, t, c, w) => `<text x="${x}" y="${y}" font-family="'Baloo 2',Inter,sans-serif" font-weight="${w || 700}" font-size="${s}" fill="${c}" text-anchor="middle">${t}</text>`;

  // ── Chi tiết dùng lại ──
  const may = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${f('M0 0q-4-16 14-16 6-18 28-14 18-14 34 4 22-4 24 14 18 0 16 12z', '#f4fbf8')}${f('M0 0q40-6 116 0-8 6-58 6T0 0z', '#d5ecec')}</g>`;
  const nut = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s || 1})">${l('M0 0l14 8 4 12 16 6M18 20l-6 12', 1.5, '#8d7247')}</g>`;
  const gach = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s || 1})">${f('M0 0l26-6 24 4 14 12-6 12-30 4-26-8z', '#c4694a')}${l('M4 2l50-2M2 10l58 1M10 18l44 2M18-3l1 6M36-4v6M12 3l1 7M30 2v8M48 2v8M22 11v8M40 11v8', 1.3, '#8d4230')}</g>`;
  const co = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s || 1})">${p('M0 0q-2-10-9-14 8 1 10 8 0-12 6-18 0 10-1 16 4-6 10-7-6 5-8 15z', '#5c9c50', 1.4)}</g>`;
  const ghe = (x, y) => `<g transform="translate(${x} ${y})">${R(-40, -30, 80, 9, '#c9c2b4', 1.8)}${p('M-32-21h12v21h-12zM20-21h12v21H20z', '#a8a192', 1.8)}${f('M-38-28h60v2.500h-60z', '#e3ddd0')}</g>`;
  const laco = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${R(-3, -150, 6, 150, '#a9b4bd', 1.8)}${e(0, -153, 5, 4, '#ccd5dc', 1.6)}<g class="sn-co">${p('M4-146q20-8 38 0t36-1l-2 46q-18 7-36 0t-36 1z', '#da251d', 2)}${SAO(40, -121, 13)}</g></g>`;
  /** Tán cây: khối chính, mảng sáng phía trên, vài nét lá. */
  const than = (c, c2) => p('M-13 0q6-46-2-84-8-26-34-44l7-7q22 12 34 32 2-32-6-58h12q8 26 6 56 12-24 36-36l5 8Q18-112 14-76q-6 44 8 76z', c, 2.2) + f('M4-10q-4-36 2-66l5 2q-5 34 2 64z', c2);
  const tan = (c, c2, v) => p('M-104-112q-22-8-14-30 6-18 26-16-8-24 16-34 14-6 26 2 6-26 36-28 24-2 34 16 18-14 38-4 20 12 14 32 26-4 34 16 6 20-16 30 4 18-16 24-18 6-30-8-16 18-40 10-10 14-32 8-16-4-18-16-24 14-38-2-10 4-20 0z', c, 2.4) + f('M-82-150q-4-20 16-24 12-4 20 4 6-22 30-24 20 0 28 16 14-10 30-2-30 6-38 24-18-8-34 4-14-10-30-2-10-2-22 4z', c2) + (v || '');
  // Lá cây theo mùa: phượng đỏ rực mùa hè, bàng chuyển vàng mùa thu rồi đỏ mùa đông
  const LA = {
    phuong: { xuan: ['#6fae55', '#93c871', '#4f8a3f'], he: ['#d8402f', '#ee6a4d', '#a52a1e'], thu: ['#8fae4a', '#b5c75e', '#6a8a36'], dong: ['#6a8f55', '#86a86a', '#4d6e3e'] },
    bang: { xuan: ['#7cc35c', '#a6dc7e', '#559a3f'], he: ['#5fa04a', '#84bd5e', '#3d7433'], thu: ['#d1a93a', '#e6c95e', '#a5822a'], dong: ['#c4572f', '#e07a45', '#93391f'] },
  };
  let MUA = 'he'; // mùa đang vẽ (bg() đặt trước khi vẽ)
  const NET = 'M-70-128q10 8 22 2M-6-150q10 8 22 2M46-132q10 8 22 2M-24-118q8 6 16 2';
  const caySong = (loai) => { const c = LA[loai][MUA] || LA[loai].he; return tan(c[0], c[1], l(NET, 2, c[2])); };
  const phuong = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${than('#6b4a3c', '#8a6350')}${caySong('phuong')}</g>`;
  const bang = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${than('#6b4a3c', '#8a6350')}${caySong('bang')}</g>`;
  const bui = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${p('M-60 0q-14-14 0-28 4-22 26-18 10-22 32-12 22-12 32 10 24-2 24 22 14 12 4 26z', '#6f9f58', 2)}${f('M-44-24q8-18 26-12 10-14 26-6-18 4-22 14-14-4-30 4z', '#8db872')}</g>`;
  const nen = (c1, c2, ve) => R(-20, 262, 1320, 180, c1, 0) + f('M-20 262h1320v12H-20z', c2) + ve;

  // ── Chiều sâu (2.5D bằng mảng phẳng): mặt trên sáng, mặt đứng tối, bóng đổ là một mảng tối trong suốt. Không gradient. ──
  const BONG = '#3a2a1e';
  const mo_ = (s, a) => s.replace(/\/>$/, ` opacity="${a}"/>`);
  /** Bóng đổ phẳng dưới đồ vật đứng trên sân. */
  const bong = (x, y, rx, ry, a) => mo_(e(x, y, rx, ry, BONG, 0), a || .2);
  /** Gạch lát sân theo phối cảnh: đường dọc chụm về điểm tụ (vx, vy), đường ngang dày dần khi lại gần. */
  function latGach(vx, vy, y0, mau, tu, den) {
    const ys = [0, .07, .16, .28, .44, .66, 1].map((t) => y0 + (430 - y0) * t * t * .35 + (430 - y0) * t * .65);
    const doc = N(15, (k) => { const xb = -260 + k * 130, x0 = vx + (xb - vx) * (y0 - vy) / (430 - vy); return (tu == null || xb < tu || xb > den) ? `M${x0.toFixed(1)} ${y0}L${xb} 430` : ''; });
    return l(ys.slice(1).map((y) => `M-20 ${y.toFixed(1)}h1320`).join('') + doc, 1.1, mau);
  }
  /** Bậc hè: mặt trên hình thang (rộng dần về phía trước), mặt đứng tối hơn, bóng hắt xuống sân. */
  const he = (x1, x2, y, sau, cao, tren, dung) => f(`M${x1} ${y - sau}H${x2}l${sau * 1.4} ${sau}H${x1 - sau * 1.4}z`, tren) + R(x1 - sau * 1.4, y, x2 - x1 + sau * 2.8, cao, dung, 1.8) + mo_(f(`M${x1 - sau * 1.4} ${y + cao}h${x2 - x1 + sau * 2.8}l-10 9H${x1 - sau * 1.4 + 10}z`, BONG), .16);
  /** Cột vuông: mặt trước sáng, cạnh phải tối, chân cột và đầu cột nhô ra. */
  const cot = (x, y, w, h, c, c2) => R(x, y, w, h, c, 1.8) + R(x + w - 4, y + 1, 3, h - 2, c2, 0) + R(x - 2, y + h - 7, w + 4, 7, c2, 1.4) + R(x - 2, y, w + 4, 5, c, 1.4);
  /** Lan can tầng 2: tay vịn, con tiện, dầm dưới. */
  const lanCan = (x1, x2, y, h) => R(x1, y, x2 - x1, 5, '#f4e3b9', 1.6) + l(N(Math.floor((x2 - x1) / 13), (k) => `M${x1 + 8 + k * 13} ${y + 5}v${h - 5}`), 3.2, '#efd9a6') + l(N(Math.floor((x2 - x1) / 13), (k) => `M${x1 + 9.5 + k * 13} ${y + 5}v${h - 5}`), 1, '#c9a865');

  // ── Trời, thời tiết, dịp lễ: mảng phẳng, không gradient. CANH do bg() đặt trước khi vẽ. ──
  let CANH = { mua: 'he', buoi: 'sang', troi: 'nang', dip: '' };
  const DEM = () => CANH.buoi === 'toi', XAM = () => /mua|phun/.test(CANH.troi);
  const MAU_TROI = () => DEM() ? (XAM() ? '#1c2738' : '#22324f')
    : XAM() ? '#b4c4cc' : CANH.troi === 'may' ? '#c3d6de' : CANH.buoi === 'chieu' ? '#b9e0ea' : CANH.buoi === 'trua' ? '#9fd9ee' : '#a6e3ec';
  /** Mây màu theo trời: nắng trắng, nhiều mây xám nhạt, mưa xám đậm, đêm xanh thẫm. */
  const mayMau = (x, y, sc, c1, c2) => `<g transform="translate(${x} ${y}) scale(${sc})">${f('M0 0q-4-16 14-16 6-18 28-14 18-14 34 4 22-4 24 14 18 0 16 12z', c1)}${f('M0 0q40-6 116 0-8 6-58 6T0 0z', c2)}</g>`;
  function troi(mays) {
    const dem = DEM(), xam = XAM(), nhieu = xam || CANH.troi === 'may';
    const c1 = dem ? '#3a4a68' : xam ? '#8fa0aa' : CANH.troi === 'may' ? '#e6edf0' : '#f4fbf8', c2 = dem ? '#2f3d58' : xam ? '#7a8b95' : CANH.troi === 'may' ? '#cfdbe0' : '#d5ecec';
    let v = R(-20, 0, 1320, 270, MAU_TROI(), 0);
    if (dem) v += N(16, (k) => f(`M${40 + k * 79 + (k % 3) * 11} ${8 + (k * 37) % 30}l2 5 5 2-5 2-2 5-2-5-5-2 5-2z`, '#f4ead2')); // sao
    if (!xam && CANH.troi !== 'may') {
      // mặt trời theo buổi: sáng bên trái, trưa giữa trời, chiều bên phải; tối là trăng (Trung thu thì trăng tròn to)
      const [sx, sy] = dem ? [1110, 26] : CANH.buoi === 'sang' ? [190, 30] : CANH.buoi === 'trua' ? [1010, 22] : [1150, 34];
      v += dem ? (CANH.dip === 'trungthu' ? e(sx, sy, 20, 20, '#f6e7a8', 2) + e(sx - 6, sy - 4, 4, 3, '#e2cf86', 0) + e(sx + 7, sy + 6, 3, 3, '#e2cf86', 0)
        : e(sx, sy, 14, 14, '#f4ead2', 2) + e(sx + 6, sy - 4, 12, 12, MAU_TROI(), 0))
        : e(sx, sy, 17, 17, CANH.buoi === 'chieu' ? '#f6b04a' : '#ffd23f', 2) + l(`M${sx - 27} ${sy}h-8M${sx + 27} ${sy}h8M${sx} ${sy - 27}v-6`, 2.4, CANH.buoi === 'chieu' ? '#f6b04a' : '#ffd23f');
    }
    const ds = nhieu ? mays.concat(mays.map(([x, y, sc]) => [x + 230, y - 8, sc * .85])) : mays;
    return v + ds.map(([x, y, sc]) => mayMau(x, y, sc, c1, c2)).join('');
  }
  /** Mặt đất: vũng nước khi mưa, lá rụng mùa thu và đông, cánh hoa mùa xuân. */
  function datMua() {
    let v = '';
    if (XAM()) v += [[220, 360, 46], [760, 400, 58], [1080, 350, 40]].map(([x, y, r]) => e(x, y, r, r * .22, '#9fb3bd', 1.4) + l(`M${x - r * .5} ${y - 2}h${r * .45}`, 2, '#c9d8de')).join('');
    const la = CANH.mua === 'thu' ? ['#d9a93a', '#c98a2c'] : CANH.mua === 'dong' ? ['#b85a32', '#93391f'] : CANH.mua === 'xuan' ? ['#f2a7b8', '#e9879c'] : CANH.mua === 'he' ? ['#d8402f', '#ee6a4d'] : null;
    if (la) v += N(14, (k) => { const x = 60 + (k * 97) % 1180, y = 300 + (k * 53) % 120; return f(`M${x} ${y}q5-6 10 0-5 6-10 0z`, la[k % 2]); });
    return v;
  }
  const chuoi = (x1, x2, y, n, mau) => l(`M${x1} ${y}Q${(x1 + x2) / 2} ${y + 16} ${x2} ${y}`, 1.4, '#6b5a44') + N(n, (k) => { const t = (k + .5) / n, x = x1 + (x2 - x1) * t, yy = y + 16 * 4 * t * (1 - t) * .5 + 2; return p(`M${x - 7} ${yy}h14l-7 12z`, mau[k % mau.length], 1.2); });
  const den = (x, y) => l(`M${x} ${y - 14}v10`, 1.4, '#6b5a44') + e(x, y + 6, 10, 12, '#d9352b', 2) + R(x - 6, y - 6, 12, 3, '#f2c14f', 1) + R(x - 6, y + 17, 12, 3, '#f2c14f', 1) + l(`M${x} ${y + 20}v8`, 1.6, '#f2c14f');
  const ongsao = (x, y, c) => l(`M${x} ${y - 16}v8`, 1.4, '#6b5a44') + p(global.EduArenaBan.KIT.star ? global.EduArenaBan.KIT.star(x, y + 6, 13) : `M${x} ${y - 6}l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z`, c, 1.8);
  const bangron = (x, y, w, chuTxt, mau, chuMau) => R(x - w / 2, y, w, 22, mau, 2, 2) + l(`M${x - w / 2 + 4} ${y}l-6-8M${x + w / 2 - 4} ${y}l6-8`, 1.4, '#6b5a44') + chu(x, y + 16, 12, chuTxt, chuMau || '#ffe28a', 800);
  const chauHoa = (x, y, hoa) => p(`M${x - 14} ${y}l4 18h20l4-18z`, '#b5452f', 1.8) + l(`M${x} ${y}v-22M${x} ${y - 10}l-12-10M${x} ${y - 14}l12-8`, 1.6, '#6b4a3c') + N(7, (k) => e(x + [-14, -6, 2, 10, -10, 6, 0][k], y - [22, 30, 26, 20, 14, 12, 36][k], 4, 4, hoa, 1));
  /** Trang trí theo dịp, vẽ đè lên dãy lớp (khu sân) hoặc cổng (khu cổng). */
  function dipSan() {
    switch (CANH.dip) {
      case 'tet': return bangron(640, 108, 220, 'CHÚC MỪNG NĂM MỚI', '#c8402f') + [119, 327, 951, 1159].map((x) => den(x, 88)).join('') + chauHoa(548, 262, '#f2c14f') + chauHoa(732, 262, '#f2a7b8');
      case 'khaigiang': return bangron(640, 108, 250, 'CHÀO MỪNG NĂM HỌC MỚI', '#c8402f') + chuoi(30, 640, 50, 14, ['#da251d', '#f2c14f', '#2f7fc4']) + chuoi(640, 1250, 50, 14, ['#da251d', '#f2c14f', '#2f7fc4']);
      case 'trungthu': return [119, 327, 431, 847, 951, 1159].map((x, k) => ongsao(x, 92, ['#da251d', '#f2c14f'][k % 2])).join('');
      case 'nhagiao': return bangron(640, 108, 300, 'CHÀO MỪNG NGÀY NHÀ GIÁO 20-11', '#2f7fc4', '#fff') + chauHoa(548, 262, '#e9879c') + chauHoa(732, 262, '#f2c14f');
      default: return '';
    }
  }
  function dipCong() {
    switch (CANH.dip) {
      case 'tet': return den(560, 128) + den(720, 128) + chauHoa(470, 262, '#f2c14f') + chauHoa(810, 262, '#f2a7b8');
      case 'khaigiang': return chuoi(-20, 500, 176, 12, ['#da251d', '#f2c14f', '#2f7fc4']) + chuoi(780, 1300, 176, 12, ['#da251d', '#f2c14f', '#2f7fc4']) + bangron(640, 124, 220, 'CHÀO MỪNG NĂM HỌC MỚI', '#c8402f');
      case 'trungthu': return ongsao(500, 132, '#da251d') + ongsao(780, 132, '#f2c14f');
      case 'nhagiao': return bangron(640, 124, 250, 'CHÀO MỪNG 20-11', '#2f7fc4', '#fff');
      default: return '';
    }
  }
  /** Tối: lớp phủ đêm (một màu, trong suốt) rồi đèn phòng học sáng — vẽ SAU lớp phủ nên vẫn rực.
      Tầng trệt: đèn phủ ĐÚNG ô kính cửa sổ của phòng (x-95…x-9, khớp phong()), mờ vừa đủ để vẫn thấy bảng đen,
      máy tính, giá sách bên trong; thêm vệt sáng hắt xuống sân trước cửa sổ. */
  function demSan() {
    if (!DEM()) return CANH.buoi === 'chieu' && !XAM() ? R(-20, 0, 1320, 440, '#f6b04a', 0).replace('/>', ' opacity=".07"/>') : '';
    const mo = (s, a) => s.replace('/>', ` opacity="${a}"/>`);
    return mo(R(-20, 0, 1320, 440, '#0d1a33', 0), '.42') + N(12, (k) => (k === 5 || k === 6 || k % 3 === 1 ? '' : mo(R(46 + k * 104, 86, 40, 21, '#ffd96b', 0), '.85')))
      + Object.keys(PHONG).map((id) => { const x = PHONG[id].x; return mo(R(x - 95, 199, 86, 46, '#ffd96b', 0), '.32') + mo(f(`M${x - 95} 264h86l26 34H${x - 118}z`, '#ffd96b'), '.16'); }).join('');
  }
  function demCong() {
    if (!DEM()) return CANH.buoi === 'chieu' && !XAM() ? R(-20, 0, 1320, 440, '#f6b04a', 0).replace('/>', ' opacity=".07"/>') : '';
    return R(-20, 0, 1320, 440, '#0d1a33', 0).replace('/>', ' opacity=".42"/>') + N(8, (k) => (k % 3 === 2 ? '' : R(440 + k * 68, 112, 40, 34, '#ffd96b', 0).replace('/>', ' opacity=".8"/>'))) + R(-76, -84, 132, 56, '#ffd96b', 0).replace('<rect', '<rect transform="translate(1004 264)"').replace('/>', ' opacity=".5"/>');
  }

  // ── SÂN TRƯỜNG: một dãy lớp như trường thật, 4 phòng chức năng 2 bên sảnh chính ──
  const TUONG = '#e6c98c', TUONG_D = '#cfab69', COT = '#f0dbaa';
  const cua = (x, y, mo) => R(x - 24, y - 52, 48, 52, '#8e5442', 1.8) + (mo ? R(x - 1, y - 49, 22, 49, '#4b2f2a', 1.4) : '') + R(x - 21, y - 49, 19, 49, '#a86a53', 1.2) + (mo ? '' : R(x + 2, y - 49, 19, 49, '#a86a53', 1.2)) + l(`M${x - 18} ${y - 42}h13M${x - 18} ${y - 36}h13M${x - 18} ${y - 30}h13${mo ? '' : `M${x + 5} ${y - 42}h13M${x + 5} ${y - 36}h13M${x + 5} ${y - 30}h13`}`, 1.1, '#7a4536');
  /** Vị trí, màu nhận diện của từng phòng (arena-san.js dùng chung để đặt chỗ bấm, cửa sáng, khoá). */
  const PHONG = {
    lop: { x: 145, mau: '#c8402f', ten: 'LỚP HỌC' },
    tin: { x: 375, mau: '#2f7fc4', ten: 'PHÒNG TIN HỌC' },
    tv: { x: 905, mau: '#3f9a62', ten: 'THƯ VIỆN' },
    tt: { x: 1135, mau: '#8a4f9e', ten: 'TRUYỀN THỐNG' },
  };
  // Biểu tượng trắng 26×26 trên ô vuông màu của biển
  const HINH = {
    lop: (x, y) => R(x, y + 3, 26, 18, '#2f5d46', 1.4) + l(`M${x + 5} ${y + 9}h9M${x + 5} ${y + 14}h14`, 1.4, '#fff') + l(`M${x + 6} ${y + 21}l-3 5M${x + 20} ${y + 21}l3 5`, 1.6, '#fff'),
    tin: (x, y) => R(x + 1, y + 2, 24, 16, '#fff', 1.4, 2) + R(x + 4, y + 5, 18, 10, '#6fc0e4', 0) + l(`M${x + 13} ${y + 18}v4M${x + 7} ${y + 23}h12`, 1.8, '#fff'),
    tv: (x, y) => p(`M${x + 13} ${y + 6}q-6-4-12-2v17q6-2 12 2zM${x + 13} ${y + 6}q6-4 12-2v17q-6-2-12 2z`, '#fff', 1.4) + l(`M${x + 4} ${y + 9}h6M${x + 4} ${y + 13}h6M${x + 16} ${y + 9}h6M${x + 16} ${y + 13}h6`, 1, '#8aa'),
    tt: (x, y) => e(x + 13, y + 13, 12, 12, '#e9b44a', 1.4) + e(x + 13, y + 13, 7.500, 7.500, 'none', 1.1) + SAO(x + 13, y + 13, 5),
  };
  const CUA = (x, mo) => R(x + 10, 196, 54, 66, '#8e5442', 2) + (mo ? R(x + 13, 199, 48, 63, '#3a2622', 0) + p(`M${x + 13} 199l14 5v58h-14z`, '#a86a53', 1.2)
    : R(x + 13, 199, 23, 63, '#a86a53', 1.2) + R(x + 38, 199, 23, 63, '#a86a53', 1.2) + l(`M${x + 17} 208h15M${x + 17} 215h15M${x + 42} 208h15M${x + 42} 215h15`, 1.1, '#7a4536') + e(x + 33, 232, 1.6, 1.6, '#e8c98f', 1));
  const RUOT = {
    lop: (x) => R(x - 92, 202, 88, 40, '#2f5d46', 1.4) + l(`M${x - 84} 212h30M${x - 84} 220h44M${x - 84} 228h22`, 1.4, '#e8f0e8') + N(3, (k) => R(x - 88 + k * 28, 236, 22, 8, '#b5814f', 1.1)),
    tin: (x) => N(2, (k) => `<g transform="translate(${x - 72 + k * 44} 238)">${R(-16, -28, 32, 22, '#33424f', 1.6, 2)}${R(-13, -25, 26, 16, '#6fc0e4', 0)}${f('M-10-22h10v3h-10zM-10-17h15v3h-15z', '#e9f7fd')}${R(-21, -4, 42, 6, '#b5814f', 1.4)}</g>`),
    tv: (x) => N(2, (r) => R(x - 94, 213 + r * 26, 90, 4, '#b5814f', 1.2) + N(8, (k) => R(x - 90 + k * 10.6, 196 + r * 26 + (k * 7 % 5), 8, 17 - (k * 7 % 5), ['#c8402f', '#2f7fc4', '#3f9a62', '#e2a42c', '#7a5a99'][(k * 3 + r) % 5], .8))),
    tt: (x) => R(x - 90, 204, 30, 22, '#da251d', 1.2) + SAO(x - 75, 215, 6) + e(x - 36, 222, 14, 14, '#c99a4a', 1.4) + e(x - 36, 222, 8, 8, 'none', 1) + SAO(x - 36, 222, 4) + R(x - 90, 232, 82, 10, '#7a5a3a', 1.2),
  };
  function phong(id, mo) {
    const { x, mau, ten } = PHONG[id];
    const bien = R(x - 98, 152, 196, 36, mau, 2.2, 3) + R(x - 92, 157, 30, 26, '#0002', 0, 2) + HINH[id](x - 90, 157) + chu(x + 16, 177, ten.length > 10 ? 16 : 19, ten, '#fff', 800);
    // ô kính lõm vào tường (bóng ở mép trên, mép trái), bậu cửa nhô ra; biển có độ dày (mặt dưới tối)
    return R(x - 106, 148, 212, 114, TUONG, 2.2) + R(x - 96, 186, 196, 5, '#00000026', 0) + bien + R(x - 98, 196, 92, 52, '#5a4636', 2) + R(x - 95, 199, 86, 46, '#eadcc0', 0) + RUOT[id](x)
      + f(`M${x - 95} 199h86v5H${x - 90}v41h-5z`, '#3a2a1e38') + l(`M${x - 52} 199v46`, 2, '#5a4636') + R(x - 102, 247, 100, 5, '#f0dbaa', 1.6) + R(x - 100, 252, 96, 3, '#00000022', 0) + CUA(x, mo)
      + f(`M${x + 13} 199h48v4H${x + 17}v59h-4z`, '#3a2a1e30');
  }
  const trong = `<g transform="translate(726 270)">${p('M-20 0l7-22M20 0l-7-22M-15-7h30', 'none', 3.4)}${p('M-22-50q-7 15 0 31h44q7-16 0-31z', '#b5452f', 2)}${e(0, -50, 22, 7, '#f0dfba', 2)}${l('M-23-43q23 8 46 0M-23-26q23 8 46 0', 1.3, '#e9b44a')}</g>`;
  const bangtin = `<g transform="translate(548 300)">${R(-40, -84, 6, 84, '#7a4e36', 1.8)}${R(34, -84, 6, 84, '#7a4e36', 1.8)}${p('M-50-96h100l-8-14h-84z', '#b5452f', 2)}${R(-46, -96, 92, 58, '#7a4e36', 2.2, 2)}${R(-41, -91, 82, 48, '#2f5d46', 1.4)}${R(-36, -86, 24, 18, '#f4ead2', 1)}${R(-8, -84, 20, 26, '#f2c14f', 1)}${R(16, -86, 20, 16, '#cfe4ef', 1)}${R(-34, -64, 22, 16, '#f2a08c', 1)}${l('M-32-80h16M-32-75h12M-4-78h12M-4-72h12M20-80h12', 1, '#8a7a5a')}${chu(0, -101, 11, 'BẢNG TIN', '#fff', 800)}</g>`;
  /** Bục cờ 2 tầng (mặt trên sáng, mặt đứng tối), cột cờ cắm giữa. */
  const bucCo = () => bong(640, 309, 64, 7, .22) + he(600, 680, 298, 6, 9, '#e6dfd2', '#c3b9a7') + he(618, 662, 289, 5, 7, '#efe9de', '#cfc6b6') + e(640, 287, 6, 2.4, '#9aa7b1', 1.2);
  const san = (mo) => {
    const m = mo || {};
    return troi([[300, 34, 1], [860, 26, 1.2]]) + phuong(-14, 250, 1.2) + bang(1300, 252, 1.2)
      // mái ngói: bờ nóc, mái dốc, dưới mái là mặt hiên tối (thấy từ dưới lên)
      + p('M30 44h1220l24 30H6z', '#c8472f', 2.4) + R(34, 38, 1212, 8, '#a63a26', 2, 2) + l('M30 52h1220', 2, '#e47a5c') + N(40, (k) => l(`M${48 + k * 30.500} 48l-2 24`, .9, '#a63a26'))
      // tầng 2: tường lùi vào trong bóng mái, có ban công + lan can nhô ra
      + R(14, 74, 1252, 72, TUONG_D, 2.2) + N(12, (k) => (k === 5 || k === 6 ? '' : cua(66 + k * 104, 134, k % 4 === 2))) + N(13, (k) => cot(8 + k * 104, 74, 14, 72, COT, '#d6bb83'))
      + f('M6 74h1268l-8 7H14z', '#8e3a28') + mo_(R(14, 81, 1252, 10, BONG, 0), .16)
      + lanCan(14, 1266, 108, 24) + f('M10 130h1260l10 6H0z', '#f6e7c2') + R(0, 136, 1280, 12, '#e3c98f', 2) + l('M4 141h1272', 1.2, '#cfae72')
      + R(552, 56, 176, 50, '#33659a', 2.2, 2) + R(556, 106, 168, 4, '#00000030', 0) + chu(640, 76, 17, 'TIÊN HỌC LỄ', '#fff') + chu(640, 97, 17, 'HẬU HỌC VĂN', '#fff')
      // tầng 1: sảnh chính ở giữa, 2 phòng mỗi bên; bóng ban công hắt lên tường
      + R(14, 148, 1252, 114, TUONG, 2.2) + R(574, 178, 132, 84, '#8e5442', 2.2) + p('M580 262v-70q60-26 120 0v70z', '#5b3d33', 1.6) + f('M580 262v-70q60-26 120 0v8q-60-24-120 0v62z', '#3a2622') + l('M640 182v80', 2, '#3a2622') + R(560, 166, 160, 14, COT, 1.8) + R(562, 180, 156, 4, '#00000026', 0)
      + Object.keys(PHONG).map((id) => phong(id, m[id])).join('') + N(5, (k) => cot([26, 254, 484, 784, 1014][k] + 4, 148, 12, 114, COT, '#d6bb83')) + cot(1250, 148, 16, 114, COT, '#d6bb83')
      + mo_(R(14, 148, 1252, 12, BONG, 0), .17)
      + gach(520, 214, .6) + nut(740, 212, 1) + gach(764, 238, .5) + nut(1270, 176, .8)
      // sân lát gạch theo phối cảnh, hành lang có bậc, bậc tam cấp trước sảnh
      + nen('#b9aa95', '#a39480', f('M40 330q120-40 300-14t210 0q-30 34-180 30T40 330z', '#ab9b85') + f('M840 372q130-30 300-10 90 10 120 36-160 30-300 12-120-6-120-38z', '#ab9b85') + latGach(640, 120, 274, '#a6967d') + l('M420 330l40 22 12 34 60 20M472 386l-30 30M930 320l-30 26 8 30M180 396l60-12 40 18', 1.6, '#8f806c'))
      + he(14, 1266, 262, 10, 12, '#e6d3a4', '#c9a565') + he(574, 706, 282, 8, 8, '#ece3d0', '#cfc3ab')
      + co(262, 292) + co(1000, 296, 1.1) + co(40, 392, 1.3) + co(1240, 410, 1.4)
      + datMua() + bong(548, 301, 56, 7) + bangtin + laco(640, 300, 1) + bucCo() + bong(726, 271, 30, 5) + trong + f('M150 330l7 3-5 5-7-3zM112 352l7 3-5 5-7-3zM196 312l6 2-4 5-6-3zM88 322l6 2-4 5-6-3z', '#d8402f')
      + demSan() + dipSan();
  };

  // ── CỔNG TRƯỜNG ──
  const tru = (x) => R(x - 17, 120, 34, 146, '#e3b04b', 2.2) + R(x + 5, 122, 11, 142, '#c8923a', 0) + R(x - 22, 110, 44, 14, '#f0c66a', 2) + R(x - 22, 256, 44, 12, '#c8923a', 2);
  const canh = (x, d) => `<g transform="translate(${x} 0) scale(${d} 1)">${p('M0 146q44-16 92-2v114H0z', '#2f8fb5', 2.4)}${p('M7 153q40-13 78-2v42H7z', '#3b4a50', 1.6)}${N(6, (k) => R(13 + k * 12.500, 150, 5, 44, '#58b3d4', 1.2))}${R(8, 202, 76, 48, '#58b3d4', 1.6)}${f('M12 206h68v5H12z', '#8fd0e6')}</g>`;
  const banhmi = `<g transform="translate(372 270)">${e(-34, -8, 13, 13, '#4b4640', 2)}${e(-34, -8, 4, 4, '#c9c2b4', 1.2)}${e(34, -8, 13, 13, '#4b4640', 2)}${e(34, -8, 4, 4, '#c9c2b4', 1.2)}${R(-54, -52, 108, 38, '#f2f0e8', 2.2, 2)}${R(-54, -22, 108, 8, '#d63a2f', 1.6)}${R(-50, -94, 100, 42, '#d9eef2', 2)}${f('M-46-90h14l-18 34v-14z', '#f4fbfc')}${N(5, (k) => p(`M${-40 + k * 17}-58q-1-9 7-9t7 9z`, '#dd9a4b', 1.2))}${N(4, (k) => p(`M${-32 + k * 17}-68q-1-9 7-9t7 9z`, '#e8ad62', 1.2))}${p('M-60-94l8-16H52l8 16z', '#2f9457', 2)}${N(4, (k) => f(`M${-46 + k * 26}-95l5-14h12l1 14z`, '#f4ead2'))}${chu(0, -30, 17, 'BÁNH MÌ', '#c8402f', 800)}</g>`;
  const cantin = `<g transform="translate(1004 264)">${R(-92, -150, 184, 150, '#d7cdb9', 2.4)}${f('M62-148h28V-2H62z', '#bfb39c')}${R(-76, -84, 132, 56, '#5b3d33', 2)}${N(2, (r) => R(-70, -62 + r * 26, 120, 4, '#b5814f', 1.2))}${N(6, (k) => R(-66 + k * 19, -78, 13, 16, ['#e2a42c', '#c8402f', '#3f9a62'][k % 3], 1.1, 2))}${N(5, (k) => p(`M${-62 + k * 23}-36q-2-12 7-12t7 12z`, ['#f2c14f', '#f2a08c', '#9bd4ec'][k % 3], 1.1))}${R(-84, -30, 148, 10, '#c99a5f', 2)}${R(-78, -20, 136, 20, '#a8754a', 1.8)}${N(7, (k) => p(`M${-96 + k * 25}-108h25l3 22q-14 9-28 0z`, k % 2 ? '#f7f2e6' : '#d63a2f', 1.8))}<g transform="rotate(-3)">${R(-84, -152, 160, 38, '#f2c14f', 2.4, 3)}${chu(-4, -125, 27, 'CĂN-TIN', '#a82d1e', 800)}</g>${gach(58, -44, .46)}</g>`;
  const tudo = `<g transform="translate(176 268)">${l('M-60 0v-104M60 0v-104M-66-104H66', 4.600)}${l('M-60 0v-104M60 0v-104M-66-104H66', 2.200, '#c99a5f')}${[[-40, '#d9352b', 1], [-8, '#fff', 0], [26, '#2f7fc4', 0]].map(([x, c, s]) => p(`M${x - 8}-96l-8 9 5 8 4-3v34h22v-34l4 3 5-8-8-9q-12 6-24 0z`, c, 1.8) + l(`M${x + 4}-95v-8`, 1.4) + (s ? SAO(x + 4, -70, 6) : '')).join('')}${p('M-30-18L0-46l30 28q-30 8-60 0z', '#f7e3b0', 1.8)}${R(-46, -18, 92, 18, '#b5814f', 2)}${l('M-46-9h92', 1.2, '#8a5d38')}</g>`;
  const tram = `<g transform="translate(1196 268)">${R(-3, -128, 6, 128, '#7b8893', 1.8)}${R(-44, -158, 88, 46, '#2f7fc4', 2.2, 3)}${chu(0, -139, 13, 'HÀNH TRÌNH', '#fff')}${chu(0, -121, 14, 'IC3', '#ffd96b', 800)}</g>`;
  const cong = () => troi([[500, 44, 1.1], [130, 60, .9], [930, 30, 1]])
    // dãy lớp phía sau: bờ nóc, bóng mái, hành lang tầng 2
    + p('M420 78h560l16 20H404z', '#d58a6c', 2) + R(424, 72, 552, 7, '#b86d52', 1.6, 2) + R(424, 98, 552, 130, '#efd9a8', 2) + mo_(R(424, 98, 552, 7, BONG, 0), .16)
    + N(8, (k) => R(440 + k * 68, 112, 40, 34, '#b98264', 1.6) + R(440 + k * 68, 166, 40, 34, '#b98264', 1.6) + f(`M${441 + k * 68} 113h38v4h-34v28h-4zM${441 + k * 68} 167h38v4h-34v28h-4z`, '#3a2a1e33') + l(`M${460 + k * 68} 112v34M${460 + k * 68} 166v34`, 1.2))
    + f('M420 152h560l6 5H414z', '#f6e7c2') + R(414, 157, 572, 6, '#dcc28a', 1.4) + mo_(R(424, 163, 552, 5, BONG, 0), .14)
    + bui(330, 226, 1.1) + bui(880, 226, 1) + bui(1130, 230, 1.2)
    // tường rào: mặt trên của gờ tường sáng, bóng gờ hắt xuống tường, trụ có cạnh tối
    + R(-20, 184, 1320, 82, '#e6c98c', 2.4) + f('M-20 172h1320l0 6H-20z', '#f7e8c4') + R(-20, 178, 1320, 12, '#f0dbaa', 2) + mo_(R(-20, 190, 1320, 7, BONG, 0), .15) + R(-20, 250, 1320, 16, '#cfab69', 1.8)
    + N(4, (k) => { const x = [86, 296, 900, 1106][k]; return R(x, 168, 26, 98, '#e3b04b', 2) + R(x + 18, 170, 6, 94, '#c8923a', 0) + f(`M${x - 4} 160h34l4-5h-42z`, '#f7d48a') + R(x - 4, 160, 34, 10, '#f0c66a', 1.8) + mo_(R(x, 170, 26, 5, BONG, 0), .18); })
    + gach(30, 216, .8) + gach(1238, 206, .7) + nut(470, 196, 1.1) + nut(760, 200, 1) + l('M462 232a7 7 0 1 1 8 7M452 222l-4-6M478 224l5-5M452 240l-6 4', 1.6, '#b9975b') + l('M796 226q10-16 22 0v14h-22zM804 240v-9h6v9M792 226l15-13 15 13', 1.6, '#b9975b')
    + R(528, 150, 224, 116, '#b9aa95', 0) + canh(533, 1) + canh(747, -1) + tru(514) + tru(766) + R(494, 108, 292, 5, '#00000030', 0) + R(490, 66, 300, 42, '#2b6f9e', 2.6, 3) + R(497, 72, 286, 30, '#3d86b8', 0) + chu(640, 95, 24, 'TRƯỜNG TIỂU HỌC', '#fff', 800) + R(508, 104, 9, 18, '#9aa7b1', 1.6) + R(762, 104, 9, 18, '#9aa7b1', 1.6)
    // mặt đường: vỉa hè lát gạch chụm về cổng, gờ vỉa hè có mặt đứng, ngưỡng cổng
    + R(-20, 262, 1320, 180, '#d9c8b0', 0) + f('M-20 262h1320v10H-20z', '#e3d5bf') + latGach(640, 156, 272, '#c7b498') + mo_(f('M-20 266h1320v8H-20z', BONG), .1)
    + f('M540 262h200l170 180H370z', '#857f78') + f('M552 262h176l8 9H544z', '#9a948c') + l('M640 276v8M640 296v12M640 324v18M640 362v26M640 410v32', 3, '#a7a198')
    + l('M540 262L370 442M740 262l170 180', 5) + l('M540 262L370 442M740 262l170 180', 2.400, '#efe2cd') + f('M120 320l70-6 16 14-74 6zM980 336l80-6 18 14-84 6zM250 390l80-6 14 14-84 6zM1120 396l70-4 12 12-72 6z', '#c9b69c') + l('M620 300l14 24-10 20M690 372l-20 18M60 360l40 10 20 26M1060 300l30 14', 1.6, '#a39480')
    + datMua() + bong(846, 271, 16, 4) + laco(846, 270, .9) + bong(176, 270, 74, 8) + tudo + bong(372, 273, 70, 8, .24) + banhmi + mo_(f('M912 264h184l30 16H900z', BONG), .18) + cantin + bang(20, 306, 1.2) + co(236, 296) + co(930, 300, 1.2) + co(1250, 408, 1.4) + co(330, 424, 1.2)
    + demCong() + dipCong();

  // ── XÂY TRƯỜNG: 5 công trình em góp xu xây dần trên sân. Mỗi món vẽ quanh gốc (0, 0) = điểm chạm đất. ──
  const den1 = (x, toi) => `<g transform="translate(${x} 0)">${toi ? mo_(e(0, 2, 46, 9, '#ffd96b', 0), .28) : ''}${bong(0, 2, 10, 3)}${R(-5, -8, 10, 8, '#4b555e', 1.6)}${R(-2, -104, 4, 98, '#5b6670', 1.4)}${l('M0-100q0-8 10-10', 2.2, '#5b6670')}${p('M2-118h16l-3 10H5z', '#33424f', 1.6)}${R(5, -108, 10, 8, toi ? '#ffd96b' : '#f4ead2', 1.2)}</g>`;
  const XAY = {
    hoa: { ten: 'Bồn hoa', gia: 20, x: 250, y: 298, cho: [250, 314],
      ve: () => bong(0, 3, 56, 6) + R(-50, -18, 100, 18, '#c4694a', 2) + f('M-50-18h100l-5-6h-90z', '#d98263') + l('M-50-9h100M-26-18v9M0-18v9M26-18v9M-38-9v9M-12-9v9M14-9v9M38-9v9', 1.1, '#8d4230')
        + f('M-44-22h88l-2-2h-84z', '#6b4a3c') + N(9, (k) => l(`M${-40 + k * 10} -22v-${8 + (k * 5) % 7}`, 1.8, '#4f8a3f')) + N(9, (k) => e(-40 + k * 10, -30 - (k * 5) % 7, 4.2, 4.2, ['#e9879c', '#f2c14f', '#fff', '#d8402f'][k % 4], 1.2)) },
    chau: { ten: 'Chậu cây hành lang', gia: 40, x: 640, y: 262, cho: [330, 312],
      ve: () => [-560, -400, -290, -140, 140, 220, 440, 590].map((x) => `<g transform="translate(${x} 0)">${p('M-9-14h18l-3 14H-6z', '#b5452f', 1.6)}${R(-10, -16, 20, 4, '#c8573c', 1.2)}${p('M0-16q-12-10-6-24 6 8 6 24zM0-16q12-10 6-24-6 8-6 24zM0-16q-2-16 0-26 2 10 0 26z', '#5c9c50', 1.3)}</g>`).join('') },
    ghe: { ten: 'Ghế đá', gia: 60, x: 1020, y: 300, cho: [1020, 316],
      ve: () => bong(0, 2, 46, 6) + R(-30, -16, 9, 16, '#9f998c', 1.6) + R(21, -16, 9, 16, '#9f998c', 1.6) + f('M-40-24h80l4 5h-88z', '#d8d2c6') + R(-44, -19, 88, 7, '#bdb6a8', 1.8) + l('M-36-15h20M10-15h22', 1, '#9f998c') },
    cay: { ten: 'Cây bàng non', gia: 90, x: 772, y: 298, cho: [772, 314],
      ve: () => bong(0, 3, 34, 6) + e(0, -4, 26, 8, '#b5aa98', 1.8) + e(0, -6, 21, 5.500, '#6b4a3c', 0) + p('M-3-6q2-30-1-54h6q-2 24 1 54z', '#6b4a3c', 1.6)
        + p('M-40-58q-8-14 6-20 2-16 20-14 8-12 24-4 18-4 20 12 14 6 6 20-4 10-18 8-10 10-26 4-14 8-24 2-10 2-8-8z', '#5fa04a', 2) + f('M-28-74q4-10 16-8 8-10 20-2-14 2-18 10-8-4-18 0z', '#84bd5e') },
    den: { ten: 'Đèn sân', gia: 120, x: 640, y: 300, cho: [470, 314], ve: (toi) => den1(-170, toi) + den1(178, toi) },
  };
  const XAY_THU_TU = ['hoa', 'chau', 'ghe', 'cay', 'den'];
  /** Ruột <svg viewBox="0 0 1280 430"> của một công trình; moi = vừa xây (lớp sn-moc để mọc lên một lần). */
  function xay(id, c, moi) {
    const m = XAY[id];
    if (!m) return '';
    return `<g transform="translate(${m.x} ${m.y})"><g class="sn-moc${moi ? ' is-moi' : ''}">${m.ve(c && c.buoi === 'toi')}</g></g>`;
  }

  const BG = { san, cong };
  /** Lớp hạt HTML (mưa, lá, cánh hoa): ít phần tử, chỉ transform + opacity, chạy vài chục giây rồi dừng (css/arena-san.css § .sn-hat). */
  function hat(c) {
    const k = !c ? '' : c.troi === 'mua' ? 'mua' : c.troi === 'phun' ? 'phun' : c.troi === 'gio' || c.mua === 'thu' ? 'la' : c.mua === 'xuan' ? 'hoa' : c.mua === 'he' ? 'phuong' : c.mua === 'dong' ? 'kho' : '';
    if (!k) return '';
    const n = { mua: 26, phun: 22, la: 9, hoa: 9, phuong: 7, kho: 6 }[k];
    return `<div class="sn-hat is-${k}" aria-hidden="true">${N(n, (i) => `<i style="--x:${((i * 37) % 100).toFixed(0)}%;--d:${((i * 0.37) % 3).toFixed(2)}s;--t:${(k === 'mua' ? .8 + (i % 4) * .08 : k === 'phun' ? 2.2 + (i % 3) * .3 : 6 + (i % 4) * .9).toFixed(2)}s"></i>`)}</div>`;
  }
  const veCanh = (fn) => (id, mo, c) => {
    const cu = CANH, mu = MUA;
    CANH = Object.assign({ mua: 'he', buoi: 'sang', troi: 'nang', dip: '' }, c || {}); MUA = CANH.mua;
    try { return fn(id, mo); } finally { CANH = cu; MUA = mu; }
  };
  // Không truyền canh → giữ đúng tranh mùa hè, buổi sáng, trời nắng như trước (ảnh kiểm thử cũ không đổi)
  global.EduArenaSanArt = { bg: veCanh((id, mo) => (BG[id] || san)(mo)), hat, PHONG, XAY, XAY_THU_TU, xay };
})(typeof window !== 'undefined' ? window : globalThis);
