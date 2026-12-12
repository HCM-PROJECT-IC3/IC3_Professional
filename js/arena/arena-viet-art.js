/* ============================================================
   js/arena/arena-viet-art.js — ghép hình ở arena-viet-parts.js thành cảnh Việt Nam cho Đấu trường.
     scene(mode, theme)    cảnh trong trận: rộng 3200 (x từ −1100 tới 2100) để lấp kín dải ngang 1366×650, cao 600. Mặt đất, mặt nước,
                           khung thành, làn chạy đặt ĐÚNG chỗ của bảng SET trong arena-scene.js để nhân vật đứng không lệch.
     cover(mode, theme)    phần ruột cảnh cho thẻ chọn chế độ / thẻ luật chơi: giữ địa danh riêng của chế độ, trời + đồ treo theo chủ đề
     banner(theme, vb)     tranh ngang của chủ đề (đầu trang, bảng chọn cảnh, sảnh phòng)
     flyer(theme)          hình chạy/bay ngang sân khấu lúc cao trào
   Không <defs>, không gradient, không id. Không mạng, không lưu gì.
   ============================================================ */
(function (global) {
  'use strict';

  const { P, INK, o, rep, at, R1, star } = global.EduArenaVietParts;

  // ── Màu trời, cỏ, núi theo chủ đề ──
  const DAY = { sky: ['#8fd0ee', '#aee0f2', '#d3f0f3'], sun: '#ffd95e', ring: '#ffeeb0', may: ['#ffffff', '#bcdbe8'], far: ['#8fc0b0', '#74ad88'], grass: '#83bf5c', grass2: '#74b04e' };
  const set = (x) => Object.assign({}, DAY, x);
  const SKY = {
    lang: set({}),
    tet: set({ sky: ['#f9c9b4', '#fcdcc4', '#fdebd2'], sun: '#f2784b', ring: '#fbb892', may: ['#fffaf2', '#eec2a6'], far: ['#b9c79a', '#98b67c'], grass: '#8fc163', grass2: '#80b256' }),
    dongda: set({ sky: ['#f2a25a', '#f7ba74', '#fbd596'], sun: '#d8372c', ring: '#f28a50', may: ['#fde6c0', '#dd9a5c'], far: ['#b08a64', '#947a52'], grass: '#a3a852', grass2: '#949a48' }),
    haibatrung: set({ sky: ['#f7c873', '#fad88e', '#fde7b4'], sun: '#e8642c', ring: '#f7a858', may: ['#fff4d8', '#e6b468'], far: ['#9ab27c', '#7f9f62'], grass: '#94b457', grass2: '#86a64d' }),
    hungvuong: set({ sky: ['#a9d8d2', '#c6e6d8', '#e6f2da'], sun: '#f2b632', ring: '#f9dc94', may: ['#ffffff', '#b4d6c8'], far: ['#83b59c', '#68a07e'] }),
    giong: set({ sky: ['#a8c8d8', '#c8d8d4', '#ecdcb8'], sun: '#f08a24', ring: '#f9c07a', may: ['#f6efe0', '#c0b496'], far: ['#84a68c', '#6c9070'], grass: '#86ad54', grass2: '#789f4a' }),
    thongnhat: set({ sky: ['#7cc4ee', '#a0d6f2', '#cfebf4'], far: ['#9cc4b4', '#84b296'] }),
    dienbien: set({ sky: ['#c8d4c0', '#dcdfc4', '#f0e6c4'], sun: '#f08a24', ring: '#f9cc88', may: ['#f9f4e4', '#c6c0a0'], far: ['#7f9c80', '#678866'], grass: '#a09a58', grass2: '#918b4e' }),
    biendao: set({ sky: ['#6cc0ee', '#93d3f2', '#c4eaf4'] }),
    trungthu: set({ night: true, sky: ['#1d2b5c', '#283a72', '#36508a'], sun: '#fdeaa8', ring: '#5a6a9c', may: ['#4a5f98', '#6f86ba'], far: ['#263f5e', '#22364e'], grass: '#3c6a50', grass2: '#345f47' }),
    quockhanh: set({ sky: ['#7fc6ee', '#a6daf2', '#f2e8c8'], sun: '#ffd23f', ring: '#ffe9a0', far: ['#8cbcac', '#73a98e'] }),
    ghengo: set({ sky: ['#f4a884', '#f9c294', '#fcdcae'], sun: '#f2603c', ring: '#f9a878', may: ['#fdeed8', '#e0a27c'], far: ['#8fa682', '#76946c'] }),
    bachdang: set({ sky: ['#9cbcc8', '#bccfcc', '#e0dcbe'], sun: '#f08a24', ring: '#f5c484', may: ['#eeeade', '#aab6b0'], far: ['#6f9490', '#5c8280'], grass: '#86a860', grass2: '#789a54' }),
    nhagiao: set({ sky: ['#9cd4ea', '#bce2ec', '#e2f0e4'] }),
    nammoi: set({ night: true, sky: ['#1c2350', '#2f3a78', '#54579a'], sun: '#fdeaa8', ring: '#4c5896', may: ['#3d4a88', '#6c7ab8'], far: ['#2c3766', '#263058'], grass: '#3f7354', grass2: '#38684b' }),
    giangsinh: set({ night: true, sky: ['#17294a', '#224064', '#35597c'], sun: '#fdf3c8', ring: '#426890', may: ['#345578', '#6285a8'], far: ['#23405a', '#1d3850'], grass: '#3a6a58', grass2: '#33604f' }),
    phunu: set({ sky: ['#f7c4d0', '#fad8dc', '#fdeae4'], sun: '#f9a03c', ring: '#fbcf9c', may: ['#fffaf6', '#eeb8c2'], far: ['#b4c89c', '#98b480'] }),
    doan: set({ sky: ['#86c6ea', '#b0dcee', '#f4e6c0'], sun: '#f2a032', ring: '#f9d692' }),
    sach: set({ sky: ['#a6d4e4', '#c8e4e4', '#f0eedc'], sun: '#f5c144' }),
    doi: set({ sky: ['#9ad0dc', '#bfe2dc', '#eaf0d4'], far: ['#7fae98', '#649880'] }),
    sinhnhatbac: set({ sky: ['#a4d8ea', '#c8e8e8', '#f2f2dc'], far: ['#8cbb9c', '#72a884'] }),
    thieunhi: set({ sky: ['#7accf0', '#a8def4', '#dcf2f2'] }),
    he: set({ sky: ['#58bff0', '#86d2f4', '#c0eaf6'], sun: '#ffcf3f', grass: '#f0d89a', grass2: '#e6ca86' }),
    khaigiang: set({ sky: ['#8ed2f0', '#b6e2f2', '#f6ecc8'], sun: '#f9b93c', ring: '#fbdc98' }),
    chuyendoiso: set({ sky: ['#86c4ec', '#acd8f0', '#d8ecf4'], far: ['#8fb4c8', '#769fb6'] }),
    quandoi: set({ sky: ['#a8d0d4', '#c4dcd0', '#e4e8c8'], far: ['#6f9c7c', '#588866'], grass: '#7cac58', grass2: '#6e9e4e' }),
  };

  // ── Nền ──
  const X0 = -1100, W = 3200;
  const full = (y, h, c) => `<rect x="${X0}" y="${y}" width="${W}" height="${h}" fill="${c}"/>`;
  const wavy = (y, a, n) => { const N = Math.round((n || 10) * 1.6), d = W / N; return `M${X0} ${y}${rep(N, (k) => `q${d / 2} ${k % 2 ? a : -a} ${d} 0`)}`; };
  const starsBg = (n, y0, h) => rep(n, (k) => `<circle class="vn-star" cx="${X0 + 40 + ((k * 271) % 3120)}" cy="${y0 + ((k * k * 13 + k * 67) % h)}" r="${R1(1.6 + (k % 3) * .7)}" fill="#fff6c4" style="animation-delay:${R1((k % 7) * .4)}s"/>`);
  function sky(T) {
    const s = T.sky;
    const orb = T.night
      ? `<circle cx="690" cy="316" r="56" fill="${T.ring}" opacity=".6"/><circle cx="690" cy="316" r="40" fill="${T.sun}"/><path d="M676 340v-16q-12-2-8-12 4-10 16-6 10-6 14 4 10 4 0 12l-10 1 2 17z" fill="#d9bf74"/>${starsBg(40, 252, 130)}`
      : `<circle cx="690" cy="318" r="64" fill="${T.ring}" opacity=".55"/><circle cx="690" cy="318" r="50" fill="${T.ring}"/><circle cx="690" cy="318" r="35" fill="${T.sun}"/>`;
    return `${full(-300, 920, s[0])}<path d="${wavy(326, 18, 20)}V620H${X0}z" fill="${s[1]}"/><path d="${wavy(390, 18, 20)}V620H${X0}z" fill="${s[2]}"/>${orb}${[[-980, 320, .8], [-640, 296, .95], [1560, 300, .9], [1900, 330, .8], [-360, 300, .9], [-90, 340, .7], [230, 296, .85], [480, 352, .55], [930, 300, .95], [1240, 340, .75]].map(([x, y, k]) => at(P.may(...T.may), x, y, k)).join('')}`;
  }
  /** Núi xa: dav = núi đá vôi dựng đứng, còn lại đồi thoải. */
  function far(T, y, dav) {
    if (!dav) return `<path d="M${X0} ${y}v-40${rep(16, (k) => `q100 ${k % 2 ? -14 : -86} 200 ${k % 2 ? 12 : -12}`)}V${y}z" fill="${T.far[0]}"/><path d="M${X0} ${y}v-16${rep(13, (k) => `q125 ${k % 2 ? -60 : -10} 250 0`)}V${y}z" fill="${T.far[1]}"/>`;
    const peak = (w) => ([x, h]) => `M${x - w} ${y}q6 ${R1(-h * .7)} ${R1(w * .55)} ${R1(-h * .8)} 10 ${R1(-h * .28)} ${R1(w * .55)} ${R1(-h * .2)} 22 4 26 ${R1(h * .3)} 22 10 32 ${R1(h * .7)}z`;
    return `<path d="${[[-1050, 104], [-860, 130], [-640, 92], [1580, 128], [1790, 96], [1990, 122], [-430, 120], [-250, 92], [-60, 136], [130, 84], [330, 120], [560, 96], [800, 138], [990, 90], [1180, 128], [1390, 104]].map(peak(62)).join('')}" fill="${T.far[0]}"/><path d="${[[-950, 70], [-740, 82], [-540, 62], [1480, 70], [1690, 84], [1900, 66], [-340, 74], [-150, 60], [40, 86], [240, 58], [450, 78], [690, 64], [900, 84], [1090, 60], [1300, 80]].map(peak(54)).join('')}" fill="${T.far[1]}"/>`;
  }
  const tufts = (T, y, n, h) => `<path d="${rep(n, (k) => `M${X0 + 30 + k * (W / n)} ${y + ((k * 37) % h)}l4-11 3 9 4-13 3 13 4-9 3 11z`)}" fill="${T.night ? '#55906a' : '#5f9c3e'}"/>`;
  const grassG = (T, y) => `${full(y, 260, T.grass)}<path d="${wavy(y + 26, 10)}v200H${X0}z" fill="${T.grass2}"/>${tufts(T, y + 16, 38, 70)}`;
  const brickG = (y, c, l) => `${full(y, 260, c)}<path d="${rep(6, (k) => `M${X0} ${y + 6 + k * (9 + k * 3)}h${W}`)}${rep(54, (k) => { const x = X0 + k * 60; return `M${R1(500 + (x - 500) * .86)} ${y}L${R1(500 + (x - 500) * 1.4)} ${y + 130}`; })}" stroke="${l}" stroke-width="1.8" fill="none"/>`;
  const ruong = (T, y) => `${full(y, 60, T.night ? '#3d7a56' : '#a9cf62')}<path d="${rep(5, (k) => `M${X0} ${y + 8 + k * 10}h${W}`)}" stroke="${T.night ? '#2f6446' : '#8ab84a'}" stroke-width="3" stroke-dasharray="9 6" fill="none"/>`;
  const water = (y, h, T) => { const [c, l] = T.night ? ['#27508a', '#5f88bc'] : ['#4fb3d9', '#a8e0f0']; return `${full(y, h, c)}<path class="vn-water" d="${rep(36, (k) => `M${X0 + 20 + ((k * 193) % 3150)} ${y + 10 + ((k * 29) % Math.max(12, h - 16))}q9-6 18 0t18 0`)}" stroke="${l}" stroke-width="3" fill="none" stroke-linecap="round"/>`; };
  /** Ruộng bậc thang dưới chân núi. */
  const terraces = (T, y) => [[0, '#a9c65a'], [1, '#c8c25a'], [2, '#8fb652'], [3, '#bccb62'], [4, '#9cbc54']].map(([k, c]) => `<path d="M${X0} ${y - 96 + k * 21}${rep(13, (j) => `q125 ${(j + k) % 2 ? 22 : -20} 250 0`)}V${y + 10}H${X0}z" fill="${T.night ? T.far[k % 2] : c}" stroke="${T.night ? '#1c3044' : '#7d9440'}" stroke-width="2"/>`).join('');

  // ── Đồ treo trên cao; y = mép trên phần nhìn thấy ──
  const string = (y, f) => `<path d="${rep(13, (k) => `M${X0 + k * 250} ${y}q125 44 250 0`)}" stroke="${INK}" stroke-width="1.8" fill="none"/>${rep(13, (k) => [.14, .32, .5, .68, .86].map((t, j) => f(R1(X0 + k * 250 + 250 * t), R1(y + 88 * t * (1 - t)), k * 5 + j)).join(''))}`;
  const PEN = ['#d8372c', '#f2b632', '#2a7ab8', '#3c9a48', '#e8662c'];
  const pennant = (x, y, k) => `<path d="M${R1(x - 11)} ${y}h22l-11 22z" fill="${PEN[k % 5]}" ${o(1.1)}/>`;
  const denday = (x, y, k) => (k % 5 === 2 || k % 5 === 0 ? at(P.denlong(['#d8372c', '#f2b632', '#e8662c', '#3c9a48'][k % 4]), x, y + 4, .8) : '');
  const coday = (x, y) => `<rect x="${R1(x - 12)}" y="${y}" width="24" height="16" fill="#da251d" ${o(1)}/><path d="${star(x, y + 8, 4.8, 5, .382)}" fill="#ffde00"/>`;
  function hang(id, y) {
    if (id === 'tet') return string(y - 4, denday) + at(P.canh('#f48fb1', '#d8487c'), -60, y - 6) + at(P.canh('#ffd23f', '#d99a12'), 1060, y - 6, 1, true);
    if (id === 'trungthu') return string(y - 4, denday);
    if (id === 'quockhanh') return string(y - 6, (x, q, k) => (k % 3 ? coday(x, q) : pennant(x, q, k)));
    if (id === 'nammoi') return string(y - 8, denday) + [[300, 60, '#ffd95e', 44], [470, 44, '#8fe0ff', 34], [880, 62, '#ff8a8a', 46], [-140, 56, '#ffd95e', 42], [1150, 50, '#8fe0ff', 42]].map(([x, d, c, r]) => at(P.phaohoa(c, r), x, y + d)).join('');
    if (id === 'giangsinh') return string(y - 8, (x, q, k) => `<path d="${star(x, q + 8, 9, 5, .45)}" fill="${['#ffd23f', '#ff8a8a', '#8fe0ff'][k % 3]}" ${o(1)}/>`);
    if (id === 'phunu') return at(P.canh('#f48fb1', '#d8487c'), -60, y - 6) + at(P.canh('#fbd0df', '#d8487c'), 1060, y - 6, 1, true);
    if (id === 'he') return [[200, 50], [360, 84], [860, 60], [-150, 60], [1160, 74]].map(([x, d]) => at(P.hauau(), x, y + d, .8)).join('');
    if (['khaigiang', 'thieunhi', 'doan', 'doi'].includes(id)) return string(y - 6, id === 'khaigiang' ? (x, q, k) => (k % 2 ? coday(x, q) : pennant(x, q, k)) : pennant);
    if (id === 'thongnhat') return string(y - 6, coday);
    if (['lang', 'giong', 'ghengo', 'hungvuong'].includes(id)) return string(y - 6, pennant);
    if (id === 'nhagiao') return at(P.canh('#f25c54', '#b8322a'), -60, y - 6) + at(P.canh('#f25c54', '#b8322a'), 1060, y - 6, 1, true);
    if (id === 'biendao') return [[180, 46], [330, 80], [840, 52], [-160, 60], [1180, 70]].map(([x, d]) => at(P.hauau(), x, y + d, .8)).join('');
    return '';
  }

  // ── Cụm cảnh sau lưng nhân vật, chân ở y ──
  const sides = (y, s) => at(P.tre(), -380, y, s) + at(P.nhatranh(), -250, y, .95 * s) + at(P.cau(), -150, y, s) + at(P.cau(), 1150, y, s) + at(P.nhatranh(), 1260, y, .95 * s, true) + at(P.tre(), 1400, y, s, true);
  /** Cụm cảnh ngoài cùng hai bên, chỉ lộ ra ở dải ngang rất rộng trong trận. */
  function wings(y, id, mode) {
    const two = (f) => f(-980, false) + f(1980, true);
    if (mode === 'heist' && id === 'lang') return at(P.phoco(6), -850, y) + at(P.phoco(6), 1840, y);
    if (['thongnhat', 'quockhanh', 'nammoi', 'giangsinh', 'chuyendoiso'].includes(id)) return at(P.phoco(4), -700, y, .95) + at(P.phoco(4), 1670, y, .95) + two((x, f) => at(P.cau(), x, y, 1, f));
    if (['biendao', 'bachdang', 'ghengo', 'he'].includes(id)) return at(P.duacat(), -560, y, 1.1) + at(P.duacat(), 1600, y, 1.1, true) + at(P.buom(), -770, y + 10, .8) + at(P.buom('#c8322a'), 1790, y + 10, .8, true) + two((x, f) => at(P.duacat(), x, y, 1, f));
    return at(P.da(), -560, y, .9) + at(P.cau(), -690, y) + at(P.nhatranh(), -810, y, .95) + at(P.da(), 1580, y, .9) + at(P.cau(), 1710, y) + at(P.nhatranh(), 1830, y, .95, true) + two((x, f) => at(P.tre(), x, y, 1, f));
  }
  /** Bờ bên kia của ao, hồ: nhà và cây đứng trên đất chứ không mọc dưới nước. */
  const bank = (y, c) => `<path d="${wavy(y - 24, 5, 14)}V${y + 2}H${X0}z" fill="${c}" ${o(1.2)}/>`;
  const LAND = {
    lang: (y) => sides(y, 1) + at(P.tre(), 60, y, .95) + at(P.cau(), 190, y) + at(P.dinh(), 470, y, 1.02) + at(P.cohoi(150), 268, y + 4) + at(P.cohoi(150), 690, y + 4) + at(P.da(), 880, y, .95) + at(P.trau(), 1060, y + 10, .8),
    tet: (y) => sides(y, 1) + at(P.trongho(), 30, y + 6, .8) + at(P.cayneu(), 130, y, .98) + at(P.caydao('#f48fb1', '#d8487c'), 236, y + 6, .95) + at(P.nhaxua(), 470, y) + at(P.quat(), 700, y + 6, .9) + at(P.banhchung(), 784, y + 8, .8) + at(P.banhchung(), 828, y + 10, .8) + at(P.caydao('#ffd23f', '#d99a12'), 930, y + 6, .95),
    dongda: (y) => at(P.cohoi(140), -330, y) + at(P.caydao('#f48fb1', '#d8487c'), -220, y + 6) + at(P.tre(), -60, y, .9) + at(P.caydao('#f48fb1', '#d8487c'), 200, y + 6, 1.05) + at(P.cohoi(170), 330, y + 8) + at(P.ngomon(true), 480, y, .9) + at(P.cohoi(170), 630, y + 8) + at(P.caydao('#f48fb1', '#d8487c'), 770, y + 6, 1.05) + at(P.trongho(), 900, y + 8, .9) + at(P.cohoi(140), 1060, y) + at(P.caydao('#f48fb1', '#d8487c'), 1230, y + 6) + at(P.cohoi(140), 1390, y),
    haibatrung: (y) => sides(y, .9) + at(P.cohoi(160), 100, y) + at(P.tre(), 170, y, .9) + at(P.cohoi(190), 430, y) + at(P.cohoi(190), 530, y) + at(P.voi(), 320, y + 6, 1.1) + at(P.voi(), 654, y + 6, 1.1, true) + at(P.trongho(), 486, y + 8) + at(P.tre(), 830, y, .95, true) + at(P.cohoi(160), 900, y),
    hungvuong: (y) => at(P.tre(), -380, y) + at(P.da(), -200, y, .9) + at(P.cau(), 60, y) + at(P.denhung(), 500, y, .9) + at(P.trongho(), 250, y + 8, .9) + at(P.cohoi(130), 190, y + 4) + at(P.cohoi(130), 330, y + 8, .9) + at(P.cohoi(130), 664, y + 8, .9) + at(P.banhchung(), 742, y + 10, .9) + at(P.cau(), 930, y, 1.05) + at(P.da(), 1140, y, .9) + at(P.tre(), 1360, y, 1, true),
    giong: (y) => sides(y, 1) + at(P.tre(), 90, y, 1.05) + at(P.tre(), 190, y, .85) + at(P.cong(), 800, y) + at(P.cohoi(150), 270, y + 4) + at(P.cohoi(150), 910, y + 4) + at(P.ngua(), 440, y + 8, 1.08) + at(P.tre(), 1000, y, 1, true),
    thongnhat: (y) => at(P.phoco(4), -330, y, .95) + at(P.cau(), -110, y) + at(P.cau(), 90, y, 1.05) + at(P.dinhdoclap(), 480, y, .98) + at(P.co(150, 56), 226, y + 6) + at(P.co(150, 56), 716, y + 6) + at(P.cau(), 880, y, 1.05) + at(P.cau(), 1060, y) + at(P.phoco(4), 1300, y, .95),
    dienbien: (y) => at(P.tre(), -420, y, .9) + at(P.xetho(), -260, y + 4, .9) + at(P.xetho(), -110, y + 4, .9) + at(P.hamdb(), 480, y, 1.05) + at(P.xetho(), 170, y + 12) + at(P.xetho(), 820, y + 12, 1, true) + at(P.tre(), 1010, y, .85) + at(P.xetho(), 1170, y + 4, .9, true) + at(P.tre(), 1330, y),
    biendao: (y) => at(P.buom(), -330, y + 16, .8) + at(P.duacat(), -120, y, 1.1) + at(P.haidang(), 480, y, 1.05) + at(P.duacat(), 180, y + 4, 1.1) + at(P.duacat(), 830, y + 4, 1.15, true) + at(P.duacat(), 1040, y) + at(P.buom('#c8322a'), 1290, y + 16, .85),
    trungthu: (y) => sides(y, 1) + at(P.da(), 130, y, 1.05) + at(P.ongsao(), 290, y - 84) + at(P.mamco(), 480, y + 4, 1.32) + at(P.ongsao('#f08a24'), 680, y - 84) + at(P.cachep(), 820, y - 150, .8) + at(P.trongho(), 900, y + 6, .85) + at(P.da(), 1040, y, .9, true),
    quockhanh: (y) => at(P.da(), -300, y, .9) + at(P.co(140, 56), -120, y) + at(P.da(), 150, y, .9) + at(P.bong(), 250, y - 76, 1.05) + at(P.co(150, 60), 330, y + 6) + at(P.cotco(), 480, y, .84) + at(P.co(150, 60), 630, y + 6) + at(P.bong(), 720, y - 76, 1.05) + at(P.da(), 820, y, .85) + at(P.co(140, 56), 980, y) + at(P.phoco(4), 1260, y, .95),
    ghengo: (y) => at(P.duacat(), -340, y, 1.1) + at(P.duacat(), -60, y) + at(P.duacat(), 100, y, 1.15) + at(P.cohoi(150), 700, y) + at(P.cohoi(150), 180, y) + at(P.duacat(), 800, y, 1.2, true) + at(P.ghengo('#f2b632', 9), 440, y + 10, .98) + at(P.ghengo('#fffdf6', 7), 1080, y + 10, .9) + at(P.duacat(), 1360, y, 1.1, true),
    bachdang: (y) => at(P.coc(), -330, y + 8) + at(P.buom(), -160, y + 4, .95) + at(P.buom(), 330, y - 4, 1.2) + at(P.buom('#c8322a'), 680, y - 4, 1.2, true) + at(P.coc(), 140, y + 10, 1.1) + at(P.coc(), 505, y + 10, 1.1) + at(P.coc(), 860, y + 10, 1.1) + at(P.buom(), 1070, y + 2) + at(P.coc(), 1260, y + 8) + at(P.buom('#c8322a'), 1410, y + 2, .9, true),
    nhagiao: (y) => at(P.tre(), -360, y) + at(P.cau(), -190, y) + at(P.da(), 110, y) + at(P.cong(), 280, y, .8) + at(P.khuevan(), 480, y, .94) + at(P.cong(), 680, y, .8) + at(P.da(), 870, y, 1, true) + at(P.cau(), 1170, y) + at(P.tre(), 1360, y),
    nammoi: (y) => bank(y - 6, '#345f4a') + at(P.phoco(4), -330, y - 12, .9) + at(P.da(), -70, y - 6, .8) + at(P.thehuc(), 190, y - 4, 1.05) + at(P.thaprua(), 480, y - 2, 1.12) + at(P.da(), 800, y - 6, .95) + at(P.da(), 1010, y - 6, .75) + at(P.phoco(4), 1260, y - 12, .9),
    giangsinh: (y) => at(P.phoco(4), -330, y, .95) + at(P.thong(), -90, y) + at(P.thong(), 110, y, 1.15) + at(P.quatang(), 250, y + 4, 1.6) + at(P.nhatho(), 480, y, 1) + at(P.quatang(), 710, y + 4, 1.45) + at(P.thong(), 860, y, 1.25) + at(P.thong(), 1040, y, .95) + at(P.phoco(4), 1280, y, .95),
    phunu: (y) => sides(y, 1) + at(P.phuong(), 60, y) + at(P.bohoa(), 196, y + 6, 1.05) + at(P.aodai('#d8372c'), 290, y + 8, 1.05) + at(P.xehoa(), 492, y + 4, 1.36) + at(P.aodai('#2a7ab8'), 650, y + 8, 1.05) + at(P.bohoa('#f25c54', '#a8281e'), 750, y + 6, 1.05) + at(P.aodai('#8a4fa8'), 846, y + 8, .95) + at(P.phuong(), 980, y),
    doan: (y) => sides(y, .95) + at(P.tre(), 40, y, .9) + at(P.leu(), 190, y + 4, 1.1) + at(P.leu('#3c9a48'), 330, y + 2, .95) + at(P.co(160, 70), 420, y + 4) + at(P.lua(), 500, y + 8, 1.15) + at(P.leu('#e8862c'), 664, y + 2, 1) + at(P.leu(), 812, y + 4, 1.1) + at(P.trongho(), 912, y + 6, .8) + at(P.tre(), 1010, y, .95, true),
    sach: (y) => at(P.tre(), -360, y) + at(P.sach(), -200, y, .9) + at(P.da(), 40, y, .95) + at(P.sach(), 250, y + 4, 1.05) + at(P.giasach(), 480, y + 2, .92) + at(P.sach(), 710, y + 4, 1.05) + at(P.da(), 910, y, .95) + at(P.sach(), 1140, y, .9) + at(P.tre(), 1340, y, 1, true),
    doi: (y) => sides(y, .95) + at(P.tre(), 60, y, 1.05) + at(P.codoi(170), 236, y + 6) + at(P.trongdoi(), 480, y + 4, 1.38) + at(P.codoi(170), 640, y + 6) + at(P.phuong(), 830, y, .95) + at(P.tre(), 980, y, 1, true),
    sinhnhatbac: (y) => bank(y - 6, '#7fb356') + at(P.tre(), -380, y - 8) + at(P.cau(), -220, y - 8) + at(P.cau(), -60, y - 8, 1.05) + at(P.da(), 90, y - 8, .85) + at(P.cau(), 250, y - 8) + at(P.nhasan(), 480, y - 8, 1.12) + at(P.cau(), 700, y - 8) + at(P.da(), 850, y - 8, .85) + at(P.cau(), 1010, y - 8, 1.05) + at(P.tre(), 1290, y - 8, 1, true) + [[-280, 10], [-120, 12], [160, 12], [340, 14], [610, 12], [770, 14], [960, 12], [1140, 12]].map(([x, d], k) => at(P.sen(k % 2 ? '#fbd0df' : '#f48fb1'), x, y + d, .8)).join(''),
    thieunhi: (y) => sides(y, .95) + at(P.cau(), 50, y) + at(P.bong(), 170, y - 76, 1.1) + at(P.cautruot(), 290, y + 4, 1.05) + at(P.duquay(), 500, y, 1.05) + at(P.xichdu(), 700, y + 4) + at(P.bong(), 810, y - 76, 1.1) + at(P.trongho(), 880, y + 6, .85) + at(P.cau(), 990, y),
    he: (y) => at(P.duacat(), -340, y, 1.1) + at(P.duacat(), -110, y) + at(P.buom(), 70, y + 4, .9) + at(P.duacat(), 220, y, 1.15) + at(P.laucat(), 470, y + 4, 1.2) + at(P.thung(), 680, y + 8, .95) + at(P.duacat(), 860, y, 1.2, true) + at(P.buom(), 1060, y + 4, .85) + at(P.duacat(), 1300, y, 1.1, true),
    khaigiang: (y) => at(P.phuong(), -380, y) + at(P.co(140, 56), -240, y) + at(P.phuong(), -100, y, .95) + at(P.phuong(), 110, y, 1.05) + at(P.truong(), 480, y, 1.06) + at(P.co(190, 66), 246, y + 6) + at(P.bong(), 700, y - 70, 1.05) + at(P.trongho(), 776, y + 8) + at(P.phuong(), 900, y, 1.05) + at(P.co(140, 56), 1060, y) + at(P.phuong(), 1220, y) + at(P.phuong(), 1400, y, .9),
    chuyendoiso: (y) => at(P.phoco(4), -330, y, .95) + at(P.cotsong(), -90, y, 1.05) + at(P.phoco(2), 110, y, .95) + at(P.cotsong(), 250, y, 1.2) + at(P.maytinh(), 480, y, 1.35) + at(P.cotsong(), 710, y, 1.2) + at(P.phoco(2), 850, y, .95) + at(P.cotsong(), 1040, y, 1.05) + at(P.phoco(4), 1270, y, .95),
    quandoi: (y) => sides(y, 1) + at(P.cayrung(), 40, y, 1.05) + at(P.tre(), 170, y, .9) + at(P.cayrung(), 260, y, .85) + at(P.lantrai(), 440, y + 4, 1.22) + at(P.cayrung(), 860, y, 1) + at(P.cayrung(), 1000, y, 1.1, true),
  };

  // ── Địa danh riêng của từng chế độ ──
  const khe = () => `<g>${P.da()}<path d="${[[-90, -110], [-60, -92], [-20, -100], [20, -94], [64, -100], [90, -120], [-40, -150], [40, -146]].map(([x, y]) => star(x, y, 10, 5, .6)).join('')}" fill="#f2cf3a" ${o(1.2)}/></g>`;
  const LOC = {
    speed: LAND.lang,
    gold: (y) => sides(y, 1) + at(P.tre(), 80, y, .9) + at(P.cau(), 190, y) + at(P.nhatranh(), 310, y, 1.15) + at(P.rom(), 440, y + 6) + at(khe(), 690, y) + at(P.rom(), 850, y + 8, .9) + at(P.trau(), 980, y + 8, .8),
    tug: (y) => sides(y, 1) + at(P.tre(), 90, y, .95) + at(P.tre(), 210, y, .8) + at(P.cong(), 500, y, 1.15) + at(P.cohoi(150), 340, y + 2) + at(P.cohoi(150), 620, y + 2) + at(P.tre(), 790, y, .85, true) + at(P.tre(), 920, y, 1, true),
    spell: (y) => at(P.cohoi(140), -340, y) + at(P.tre(), -200, y, .9) + at(P.da(), 40, y, .8) + at(P.cohoi(150), 190, y + 4) + at(P.ngomon(), 490, y, 1.08) + at(P.cohoi(150), 764, y + 4) + at(P.da(), 940, y, .8) + at(P.tre(), 1180, y) + at(P.cohoi(140), 1330, y),
    heist: (y) => at(P.phoco(6), -300, y) + at(P.phoco(4), 170, y, 1.02) + at(P.phoco(4), 870, y, 1.02) + at(P.chuacau(), 520, y, 1.02) + at(P.phoco(6), 1310, y),
    dino: (y) => at(P.tre(), -300, y) + at(P.nhatranh(), -120, y, .8) + at(P.tre(), 1210, y, 1, true) + at(P.nhatranh(), 1350, y, .8, true),
    survival: (y) => at(P.buom(), -90, y + 4, .6) + at(P.buom(), 250, y + 4, .72) + at(P.haidang(), 640, y - 6, .92) + at(P.buom('#c8322a'), 1080, y + 8, .8, true),
    fish: (y) => sides(y, .9) + at(P.tre(), 90, y, .9) + at(P.nhatranh(), 300, y, .9) + at(P.cong(), 470, y, .85) + at(P.cau(), 590, y, .9) + at(P.da(), 740, y, .8) + at(P.trau(), 900, y + 4, .75),
  };

  // ── Cảnh ──
  // Mặt đất (chân nhân vật) của từng chế độ trong toạ độ 1000×600 — khớp oy + gy ở arena-scene.js
  const GY = { speed: 512, tug: 562, fish: 566, gold: 564, survival: 514, spell: 504, heist: 464, dino: 412 };
  const BRICK = { speed: ['#d39a72', '#bd8259'], spell: ['#c4b294', '#a99676'], heist: ['#c9bba6', '#ab9c86'] };
  const RIVER = ['bachdang', 'ghengo', 'biendao', 'he', 'nammoi', 'sinhnhatbac'];

  function body(mode, id, own) {
    const T = SKY[id];
    if (mode === 'race') return raceScene(T, id);
    if (mode === 'goal') return goalScene(T);
    if (mode === 'moon') return moonScene();
    if (mode === 'boss') return bossScene();
    const dy = (GY[mode] || 512) - 512, hy = 474;
    // own: giữ địa danh của chế độ (thẻ chọn). Trong trận, dịp lễ thì dựng cảnh của dịp đó.
    const keep = own || id === 'lang' || mode === 'survival';
    const mid = keep ? LOC[mode] || LOC.speed : LAND[id];
    const art = own || mode === 'survival' ? mid : (y) => mid(y) + wings(y, id, mode);
    const river = !keep && RIVER.includes(id);
    let s = sky(T);
    if (mode === 'survival') {
      s += far(T, 420, true) + water(414, 70, T) + art(432) + `<path d="${wavy(474, 12)}V700H${X0}z" fill="${T.night ? '#8d8460' : '#f0d89a'}"/><path class="vn-foam" d="${wavy(474, 12)}" stroke="#fffdf6" stroke-width="5" fill="none"/>${at(P.duacay(), -340, 500, 1.2)}${at(P.duacay(), 1360, 500, 1.2, true)}${rep(28, (k) => `<circle cx="${X0 + 40 + k * 113}" cy="${504 + ((k * 31) % 50)}" r="${2 + (k % 3)}" fill="${T.night ? '#6f6748' : '#d4b468'}"/>`)}`;
    } else if (mode === 'fish') {
      s += far(T, 384) + full(380, 30, T.grass) + (river ? '' : at(art(0), 100, 392, .8)) + water(396, 90, T) + (river ? at(art(0), 100, 418, .8) : '') + [[-900, 456], [-600, 436], [1560, 460], [1860, 440], [-300, 440], [-60, 462], [70, 430], [930, 438], [1060, 462], [1300, 436]].map(([x, y], k) => at(P.sen(k % 2 ? '#fbd0df' : '#f48fb1'), x, y, .9)).join('') + `<path d="${wavy(478, 8, 16)}V700H${X0}z" fill="${T.grass}" ${o(1.4)}/>${tufts(T, 494, 32, 40)}`;
    } else if (mode === 'dino') {
      s += far(T, 440, true) + (river ? water(428, 60, T) : terraces(T, hy)) + art(hy + 2) + full(hy, 230, T.night ? '#5d5140' : '#c9a468') + `<path d="M${X0} ${hy}h${W}" ${o(1.4)}/><path d="${rep(41, (k) => `M${X0 + 20 + k * 78} ${hy + 14 + ((k * 41) % 60)}q9-8 18 0z`)}" fill="${T.night ? '#453b2e' : '#a98450'}"/>`;
    } else {
      s += far(T, 440, mode === 'spell' || mode === 'gold') + ruong(T, 436);
      const b = BRICK[mode], gy = river ? 492 : hy; // có sông, biển thì bờ lùi xuống để lộ mặt nước
      s += river ? water(430, 66, T) + art(470) : full(hy - 6, 8, T.grass2) + art(hy);
      const beach = !keep && (id === 'he' || id === 'biendao');
      if (beach) s += `<path d="${wavy(gy, 7)}v300H${X0}z" fill="#f0d89a"/><path class="vn-foam" d="${wavy(gy, 7)}" stroke="#fffdf6" stroke-width="5" fill="none"/>${id === 'he' ? [[-820, '#d8372c'], [-230, '#2a7ab8'], [110, '#f08a24'], [330, '#d8372c'], [700, '#3c9a48'], [960, '#2a7ab8'], [1180, '#f08a24'], [1720, '#3c9a48']].map(([x, c]) => at(P.du(c), x, gy + 18, .8)).join('') : ''}`;
      else s += (b ? brickG(gy, ...(T.night ? ['#5c5468', '#4b4456'] : b)) : grassG(T, gy)) + `<path d="M${X0} ${gy}h${W}" ${o(1.4)}/>`;
    }
    return `<g transform="translate(0 ${dy})">${dy > 0 ? full(-80, 90, T.sky[0]) : ''}${s}<g class="vn-hang">${hang(id, 252)}</g></g>`;
  }

  /** Đường làng có làn chạy (y 205–430), cảnh thu nhỏ phía sau. */
  function raceScene(T, id) {
    const bg = id === 'lang' ? LOC.tug(0) : id === 'biendao' ? LOC.fish(0) : LAND[id](0);
    return `<g transform="translate(0 -272)">${sky(T)}</g><g transform="translate(0 -250)">${far(T, 440)}</g>${full(188, 16, T.grass)}
      <g transform="translate(-550 196) scale(.42)">${LOC.gold(0)}${at(LOC.fish(0), -1420, 0)}</g><g transform="translate(1130 196) scale(.42)">${LOC.fish(0)}${at(LOC.gold(0), 1780, 0)}</g><g transform="translate(290 196) scale(.42)">${bg}</g>
      ${full(194, 420, T.night ? '#6b5344' : '#cf9463')}<path d="M${X0} 196h${W}" ${o(1.6)}/><path d="${rep(5, (k) => `M${X0} ${240 + k * 46}h${W}`)}" stroke="#fffdf6" stroke-width="3" stroke-dasharray="26 14" opacity=".8" fill="none"/><path d="${rep(41, (k) => `M${X0 + 30 + k * 78} ${212 + ((k * 67) % 210)}q7-6 14 0z`)}" fill="${T.night ? '#4f3b2f' : '#a86f42'}"/>
      ${full(442, 170, T.grass)}${at(P.cohoi(84, 32), 892, 206)}<g class="vn-hang">${hang(id, 130)}</g>`;
  }
  /** Sân vận động, khán đài rợp cờ đỏ sao vàng. Khung thành đúng toạ độ cú sút ở arena-scene.js. */
  function goalScene(T) {
    const CROWD = ['#d8372c', '#f2b632', '#da251d', '#fffdf6', '#f08a24'];
    const crowd = CROWD.map((c, i) => `<path d="${rep(4 * 128, (n) => { const r = n >> 7, k = n & 127; if (k > 79 || (k * 3 + r * 2) % 5 !== i) return ''; return `M${X0 + 12 + k * 40 + (r % 2) * 20} ${176 + r * 22}a8.500 8.500 0 1 0 17 0 8.500 8.500 0 1 0-17 0z`; })}" fill="${c}"/>`).join('');
    return `<g transform="translate(0 -302)">${sky(T)}</g><path d="M${X0} 152h${W}v114H${X0}z" fill="${T.night ? '#3a3d5c' : '#8a98ae'}" ${o(2)}/><g class="vn-crowd">${crowd}</g>
      ${rep(25, (k) => at(P.co(34, 36), X0 + 46 + k * 126, 214 + (k % 3) * 18))}
      <path d="M${X0} 262h${W}v24H${X0}z" fill="#da251d" ${o(1.6)}/><path d="${rep(23, (k) => star(X0 + 80 + k * 142, 274, 9, 5, .382))}" fill="#ffde00"/>
      ${full(286, 330, '#5cab48')}${rep(6, (k) => full(286 + k * 52, 26, '#68b653'))}
      <g fill="none" stroke="#fffdf6" stroke-width="4"><path d="M${X0} 312h${W}M200 312v190h600V312M340 312v70h320v-70M400 502q100 60 200 0"/></g><circle cx="500" cy="420" r="5" fill="#fffdf6"/>
      <path d="M330 312l20-140h300l20 140z" fill="rgba(255,255,255,.2)"/><path d="${rep(16, (k) => `M${350 + k * 20} 172l${R1(-20 + k * 2.6)} 140`)}${rep(7, (k) => `M${347 - k * 3} ${192 + k * 20}h${306 + k * 6}`)}" stroke="#eef6ee" stroke-width="1.2" fill="none"/>
      <g ${o(2)} fill="#fffdf6"><rect x="322" y="160" width="14" height="154" rx="4"/><rect x="664" y="160" width="14" height="154" rx="4"/><rect x="322" y="154" width="356" height="14" rx="4"/></g>`;
  }
  /** Đêm rằm: trăng to có cây đa, chú Cuội; dưới đất là làng, trên trời là đèn trời. */
  function moonScene() {
    const T = SKY.trungthu, cl = ['#33488a', '#5570b4'];
    return `${full(-300, 920, '#141f48')}<path d="${wavy(130, 26)}V620H${X0}z" fill="#1b2957"/><path d="${wavy(210, 24)}V620H${X0}z" fill="#24366a"/>${starsBg(86, 14, 226)}
      <circle cx="500" cy="-74" r="232" fill="#2d4180"/><circle cx="500" cy="-74" r="192" fill="#fdeaa8"/><path d="M390 36a30 14 0 1 0 60 0 30 14 0 1 0-60 0zM572 22a24 11 0 1 0 48 0 24 11 0 1 0-48 0zM482 84a38 12 0 1 0 76 0 38 12 0 1 0-76 0z" fill="#efd488"/>
      <g fill="#a88a44"><path d="M486 92q8-26 3-48l14-1q-4 26 5 49z"/><path d="M452 46q-12-16 8-24 4-18 26-14 18-12 32 4 22 2 18 20 12 14-10 18-36 8-74-4z"/><path d="M524 92q2-18 13-18 10 2 13 18z"/><circle cx="537" cy="67" r="6.5"/></g>
      ${[[-800, 130, 1], [1780, 110, 1], [170, 120, 1], [850, 100, 1.1], [-280, 90, 1.2], [1290, 130, 1.1]].map(([x, y, k]) => at(P.may(...cl), x, y, k)).join('')}
      ${[[-620, 180], [-900, 210], [1640, 200], [1920, 170], [250, 190], [720, 170], [820, 214], [130, 226], [-160, 170], [-330, 220], [1120, 190], [1370, 160], [630, 216]].map(([x, y], k) => at(`<g class="vn-rise" style="animation-delay:${R1((k % 5) * -1.3)}s">${P.dentroi()}</g>`, x, y, .8 + (k % 3) * .2)).join('')}
      <g transform="translate(0 -198)">${far(T, 474)}</g><g transform="translate(-550 278) scale(.42)">${LOC.gold(0)}${at(LOC.fish(0), -1420, 0)}</g><g transform="translate(1130 278) scale(.42)">${LOC.fish(0)}${at(LOC.gold(0), 1780, 0)}</g><g transform="translate(290 278) scale(.42)">${LAND.trungthu(0)}</g>
      ${full(276, 340, '#2c5244')}`;
  }
  /** Phòng máy chủ: tủ máy, đèn báo động; trên tường là mặt trống đồng. */
  function bossScene() {
    const rack = (x) => `<rect x="${x}" y="196" width="112" height="286" rx="4" fill="#24365c" ${o(2)}/>${rep(8, (k) => `<rect x="${x + 9}" y="${206 + k * 34}" width="94" height="24" rx="2" fill="#31477a"/>${k % 2 ? '' : `<circle class="vn-star" cx="${x + 21}" cy="${218 + k * 34}" r="3.6" fill="${['#5fe08a', '#ffc94a', '#5fd2f5'][(k / 2) % 3]}" style="animation-delay:${R1((k % 7) * .25)}s"/>`}<path d="M${x + 34} ${218 + k * 34}h8M${x + 62} ${218 + k * 34}h32" stroke="#5670ac" stroke-width="3"/>`)}`;
    return `${full(-300, 920, '#152244')}<path d="${rep(11, (k) => `M${X0 + k * 300} 210h110l26 34h120`)}" stroke="#2a4076" stroke-width="3" fill="none"/>
      <g class="vn-drumglow">${at(P.trongdong(132, '#1d2f5e', '#d8a02c'), 500, 340)}</g>${[-1130, -1000, -870, -740, -610, 1508, 1638, 1768, 1898, 2028, -480, -350, -220, -90, 40, 170, 716, 858, 988, 1118, 1248, 1378].map(rack).join('')}
      <g class="vn-alarm">${full(196, 7, '#e5484d')}</g>${full(478, 140, '#1c2f5a')}<path d="M${X0} 478h${W}" ${o(2)}/><path d="${rep(38, (k) => { const x = X0 + k * 86; return `M${R1(500 + (x - 500) * .8)} 478L${R1(500 + (x - 500) * 1.5)} 610`; })}M${X0} 512h${W}M${X0} 556h${W}" stroke="#2e4680" stroke-width="2.2" fill="none"/><path d="M${X0} 536h${W}" stroke="#5fd2f5" stroke-width="3" stroke-dasharray="14 12"/>`;
  }

  const ok = (id) => (SKY[id] ? id : 'lang');
  const svg = (vb, inner, par) => `<svg class="vn-scene" viewBox="${vb}" preserveAspectRatio="${par || 'xMidYMid'} slice" aria-hidden="true">${inner}</svg>`;
  const scene = (mode, id) => svg(`${X0} 0 ${W} 600`, body(mode, ok(id), false));
  const cover = (mode, id) => body(mode === 'board' ? 'tug' : mode, ok(id), true);
  const banner = (id, vb) => svg(vb || '-60 246 1120 284', body(id === 'biendao' ? 'survival' : 'speed', ok(id), false), 'xMidYMax');

  const FLY = { // mỗi dịp một hình riêng, không dịp nào trùng dịp nào
    lang: ['mucdong', 150, 0], tet: ['lan', 210, 0], trungthu: ['cachep', 130, 1], quockhanh: ['cotoquoc', 120, 0], nhagiao: ['maybay', 110, 1], hungvuong: ['chimlac', 170, 1],
    giong: ['ngua', 250, 0], ghengo: ['ghengo', 300, 0], haibatrung: ['voi', 210, 0], bachdang: ['buom', 150, 0], dongda: ['daobay', 140, 1], dienbien: ['xetho', 130, 0],
    thongnhat: ['bocau', 100, 1], quandoi: ['chimen', 96, 1], biendao: ['caheo', 140, 1], nammoi: ['dentroi', 46, 1], phunu: ['buomhoa', 80, 1], doan: ['dieu', 110, 1],
    sach: ['sachbay', 120, 1], doi: ['khanquang', 110, 1], sinhnhatbac: ['cotrang', 130, 1], thieunhi: ['chongchong', 80, 1], he: ['hauau', 64, 1], khaigiang: ['bong', 100, 1],
    chuyendoiso: ['thu', 110, 1], giangsinh: ['saobang', 130, 1],
  };
  const BOX = { bong: '-50 -64 102 130', maybay: '-84 -40 138 68', buomhoa: '-46 -46 92 82', saobang: '-100 -36 144 86', dieu: '-60 -40 120 124', lan: '-136 -166 269 170', voi: '-104 -206 244 212', chimlac: '-126 -94 238 148', ngua: '-126 -236 322 242', bocau: '-62 -58 123 81', xetho: '-72 -120 146 126', hauau: '-30 -20 60 34', ghengo: '-230 -62 460 86', buom: '-70 -130 144 148', rong: '-262 -200 514 176', may: '-94 -42 153 66', denlong: '-17 -6 34 63', dentroi: '-15 -40 30 42', trongho: '-46 -128 96 132', mucdong: '-68 -140 153 144', cachep: '-96 -42 170 77', cotrang: '-80 -78 166 120', cotoquoc: '-9 -187 136 191', daobay: '-94 -54 168 79', chimen: '-64 -48 105 84', caheo: '-86 -46 159 88', sachbay: '-70 -23 140 55', khanquang: '-66 -19 122 43', chongchong: '-44 -44 88 108', thu: '-86 -46 130 84' };
  const piece = (name, ...a) => `<svg viewBox="${BOX[name]}" aria-hidden="true">${P[name](...a)}</svg>`;
  /** { svg, w, air }: hình chạy ngang sân khấu của chủ đề; air = bay trên cao. */
  function flyer(id) { const f = FLY[id] || FLY.lang; return { name: f[0], svg: piece(f[0]), w: f[1], air: !!f[2] }; }

  // ── Thứ bay trong sân, mỗi mùa một kiểu: lá tre, cánh hoa, tuyết, đom đóm, giấy màu ──
  const BAY = {
    la: ['M0 5q9-8 22-5-11 9-22 5z', ['#6f9c3a', '#8fb04a', '#c9a83c']],
    canh: ['M2 8q0-8 9-7 7 2 5 8-6 5-14-1z', ['#f48fb1', '#fbc4d4', '#e8608c']],
    mai: ['M2 8q0-8 9-7 7 2 5 8-6 5-14-1z', ['#ffd23f', '#f2b632', '#f48fb1']],
    phuong: ['M1 6q5-7 13-5 4 5 0 9-9 2-13-4z', ['#e5432c', '#f2683c', '#c8322a']],
    trang: ['M2 8q0-8 9-7 7 2 5 8-6 5-14-1z', ['#fffdf6', '#f6e4ec', '#ffffff']],
    tuyet: ['M8 2a5 5 0 1 0 .1 0z', ['#ffffff', '#e6f2fa', '#ffffff']],
    giay: ['M3 1h8l2 9H5z', ['#d8372c', '#ffd23f', '#fffdf6']],
    domdom: ['M8 5a3 3 0 1 0 .1 0z', ['#f9ee8a', '#d8f08a', '#f9ee8a']],
  };
  const MUA = {
    tet: 'mai', dongda: 'canh', phunu: 'canh', haibatrung: 'canh', dienbien: 'trang', sinhnhatbac: 'canh', giangsinh: 'tuyet', trungthu: 'domdom', quockhanh: 'giay', nammoi: 'giay', thongnhat: 'giay',
    nhagiao: 'phuong', khaigiang: 'phuong', thieunhi: 'phuong', lang: 'la', hungvuong: 'la', giong: 'la', doan: 'la', doi: 'la', sach: 'la', quandoi: 'la',
  };
  /** Trong nhà, trên trời, sân bóng và cảnh biển thì không có. Chỉ dời chỗ và đổi độ mờ nên máy yếu cũng nhẹ. */
  function drift(mode, id) {
    const kind = MUA[ok(id)];
    if (!kind || ['boss', 'moon', 'goal', 'survival'].includes(mode)) return '';
    const [d, cs] = BAY[kind];
    return `<div class="vn-drift is-${kind}" aria-hidden="true">${rep(kind === 'tuyet' ? 36 : 20, (k) => `<i style="left:${-640 + ((k * 587) % 2280)}px;--s:${[1, .75, 1.2][k % 3]};--x:${[-70, 46, -110, 64][k % 4]}px;--t:${9 + ((k * 5) % 7)}s;--d:${-((k * 3.7) % 15).toFixed(1)}s;--y:${40 + ((k * 53) % 170)}px"><svg viewBox="0 0 22 14" width="22" height="14"><path d="${d}" fill="${cs[k % 3]}"/></svg></i>`)}</div>`;
  }

  global.EduArenaVietArt = { drift, scene, cover, banner, flyer, piece, SKY };
})(typeof window !== 'undefined' ? window : globalThis);
