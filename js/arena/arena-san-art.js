/* ============================================================
   js/arena/arena-san-art.js — tranh 2 khu của Sân trường: 'cong' (cổng trường nhìn từ phố) và 'san' (sân trường, 4 phòng chức năng).
   Khung 1280×430, mặt đất từ y=262 trở xuống. Trường cấp bốn kiểu Việt Nam: tường vôi vàng, mái ngói đỏ, cửa chớp xanh, hiên gạch tàu,
   cây bàng tán tầng, cây phượng, hàng cau, lũy tre; ngoài cổng là phố: nhà ống, cột điện loa phường, quán trà đá, xe bánh mì.
   Chiều sâu bằng mảng phẳng (không gradient, không filter, không id):
     - 3 lớp trôi nhanh chậm khác nhau theo camera (arena-san.js may()): xa (trời, núi, làng) · nền (trường, sân) · cận (cành lá sát mắt);
     - càng xa càng ngả màu trời và không có nét viền; gần mới có viền mảnh, màu nâu theo vật;
     - bóng nắng qua kẽ lá in trên sân, đổ theo buổi (sáng ngả phải, chiều ngả trái).
   Đêm, chiều, trời mưa: đổi thẳng từng màu của tranh (doiMau), đèn bọc trong sang() thì giữ nguyên, nên đèn luôn nằm đúng sau vật che nó.
     EduArenaSanArt.lop(id, mo, canh)       { xa, nen, can }: ruột <svg> của 3 lớp; mo = { tin: true, ... } phòng đã mở thì cửa hé
     EduArenaSanArt.bg(id, mo, canh)        xa + nền ghép sẵn (màn chiếu phòng cả lớp, không có camera)
     EduArenaSanArt.PHONG                   tâm x, màu nhận diện, tên của từng phòng
                                            canh = EduSeason.canh(): trời theo buổi và thời tiết, lá cây theo mùa,
                                            trang trí theo dịp (Tết, Khai giảng, Trung thu, 20/11)
     EduArenaSanArt.nguoi(svg, canh)        nhuộm hình người theo ánh sáng của buổi
     EduArenaSanArt.hat(canh)               lớp hạt HTML phủ lên tranh: mưa, mưa phùn, lá rơi, cánh hoa (CSS chạy vài chục giây rồi dừng)
   ============================================================ */
(function (global) {
  'use strict';
  const { o, p, f, l, e, SAO } = global.EduArenaBan.KIT;
  const R = (x, y, w, h, c, s, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${r ? ` rx="${r}"` : ''} fill="${c}"${s === 0 ? '' : ' ' + o(s || 2)}/>`;
  const VIENTRONG = (x, y, w, h, c, d) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${c}" stroke-width="${d}"/>`;
  const N = (n, fn) => Array.from({ length: n }, (_, k) => fn(k)).join('');
  const G = (x, y, v, s) => `<g transform="translate(${x} ${y})${s ? ` scale(${s})` : ''}">${v}</g>`;
  const chu = (x, y, s, t, c, w) => `<text x="${x}" y="${y}" font-family="'Baloo 2',Inter,sans-serif" font-weight="${w || 700}" font-size="${s}" fill="${c}" text-anchor="middle">${t}</text>`;
  const so = (v) => +v.toFixed(1);
  /** Số giả ngẫu nhiên cố định theo hạt giống: lần nào vẽ cũng ra đúng một cái cây, một bức tường. */
  const ngau = (h) => () => { h = (h * 1103515245 + 12345) % 2147483648; return h / 2147483648; };
  const mo_ = (s, a) => s.replace(/\/>$/, ` opacity="${a}"/>`);
  const BONG = '#3a2a1e';

  // ── Cảnh đang vẽ (veCanh đặt trước) ──
  const CANH0 = { mua: 'he', buoi: 'sang', troi: 'nang', dip: '' };
  let CANH = CANH0;
  const DEM = () => CANH.buoi === 'toi', XAM = () => /mua|phun/.test(CANH.troi), CO_NANG = () => !DEM() && !XAM() && CANH.troi !== 'may';
  const MAU_TROI = () => DEM() ? (XAM() ? '#233252' : '#294580')
    : XAM() ? '#b9c6cb' : CANH.troi === 'may' ? '#c9d8dc' : CANH.buoi === 'chieu' ? '#f3d9b0' : CANH.buoi === 'trua' ? '#9fd4e8' : '#b4e0e6';
  /** Hướng bóng đổ: sáng nắng từ bên trái nên bóng ngả phải, chiều ngả trái, trưa nằm ngay dưới chân. */
  const HUONG = () => (CANH.buoi === 'sang' ? 1 : CANH.buoi === 'chieu' ? -1 : .15);

  // ── Màu: trộn cả một lớp tranh về một màu (không khí xa, đêm, nắng chiều, trời mưa). Đoạn bọc trong sang() giữ nguyên vì là đèn. ──
  const sang = (v) => `<!--s-->${v}<!--/s-->`;
  const tron = (hex, b, a) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - a) + parseInt(b.slice(i, i + 2), 16) * a).toString(16).padStart(2, '0')).join('');
  const dai = (h) => (h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h);
  const doiMau = (v, mau, a) => v.split(/(<!--s-->[^]*?<!--\/s-->)/).map((d) => (d.startsWith('<!--s-->') ? d
    : d.replace(/(fill|stroke)="(#[0-9a-f]{6}|#[0-9a-f]{3})"/gi, (m, t, h) => `${t}="${tron(dai(h), mau, a)}"`))).join('');
  const gon = (v) => v.replace(/<!--\/?s-->/g, '');
  /** Ánh sáng của buổi phủ lên một lớp tranh; dem = độ tối ban đêm. */
  const anhSang = (v, dem) => (DEM() ? doiMau(v, '#1a2f74', dem * .78) : XAM() ? doiMau(v, '#7f929c', .2) : CANH.buoi === 'chieu' ? doiMau(v, '#e8963e', .1) : v);
  /** Viền: gần thì nâu rõ, xa thì nhạt và mảnh. */
  const vien = (v, mau, he) => v.replace(/stroke="#3a2a1e" stroke-width="([\d.]+)"/g, (m, w) => `stroke="${mau}" stroke-width="${so(w * he)}"`);

  // ══ CÂY ══ Tán cây ghép từ hàng trăm chiếc lá gộp thành 3 đường vẽ (tối, vừa, sáng): nhìn ra lá thật mà máy chỉ vẽ 3 hình.
  const motLa = (x, y, g, d, r) => { const c = Math.cos(g), s = Math.sin(g), mx = x + c * d * .5, my = y + s * d * .5; return `M${so(x)} ${so(y)}Q${so(mx - s * r)} ${so(my + c * r)} ${so(x + c * d)} ${so(y + s * d)}Q${so(mx + s * r)} ${so(my - c * r)} ${so(x)} ${so(y)}z`; };
  /** n chiếc lá rải trong hình bầu dục, toả ra ngoài và rủ xuống. */
  function rai(cx, cy, rx, ry, n, d, r, h) {
    const q = ngau(h * 7919 + 13); let v = '';
    for (let k = 0; k < n; k++) { const a = q() * Math.PI * 2, t = Math.sqrt(q()), x = cx + Math.cos(a) * rx * t, y = cy + Math.sin(a) * ry * t; v += motLa(x, y, Math.atan2((y - cy) / ry + .55, (x - cx) / rx) + (q() - .5) * 1.1, d * (.75 + q() * .5), r); }
    return v;
  }
  // Lá theo mùa [tối, vừa, sáng]: bàng xanh mùa hè, vàng mùa thu, đỏ mùa đông; phượng nở hoa mùa hè
  const LA = {
    phuong: { xuan: ['#4b7f3d', '#69a24e', '#93c068'], he: ['#3f7238', '#5b9346', '#83b45c'], thu: ['#5f7d35', '#869f45', '#afbd60'], dong: ['#56704a', '#748d5c', '#95a878'] },
    bang: { xuan: ['#5a9440', '#7ab653', '#a7d676'], he: ['#37692f', '#4f8a3d', '#79ac52'], thu: ['#8f7a2c', '#c19a3a', '#dfc05e'], dong: ['#86351f', '#b4502c', '#d67a42'] },
  };
  const mauLa = (loai) => LA[loai][CANH.mua] || LA[loai].he;
  /** Cây bàng: tán xếp tầng ngang như cái ô nhiều lớp, lá to bản. Gốc (0, 0). */
  const TANG_BANG = [[-6, -194, 122, 14, 150], [10, -220, 98, 13, 120], [-2, -243, 64, 12, 80]];
  function bang(x, y, s, h) {
    const [c0, c1, c2] = mauLa('bang'), thua = CANH.mua === 'dong' ? .62 : 1; // mùa đông bàng rụng bớt lá
    return G(x, y, p('M-9 0q5-50 3-120l-1-116h7l1 60 40-18 3 4-42 26q-1 100 8 164z', '#7d6250', 1.6) + f('M1-4q-3-60-1-166l2 0q-1 100 5 166z', '#9a7d67') + l('M-5-158q-30-20-66-28M-4-198q-20-14-50-18M4-198q24-12 52-18', 3.600, '#7d6250') + l('M-6-20q3-8 1-16M-5-52q3-8 1-16', 1, '#5f4838')
      + TANG_BANG.map(([a, b, rx, ry, n], k) => f(rai(a, b + 4, rx, ry, Math.round(n * thua), 16, 7.500, h + k), c0) + f(rai(a, b - 2, rx * .95, ry * .8, Math.round(n * .8 * thua), 15, 6.500, h + 9 + k), c1) + f(rai(a - 8 * HUONG(), b - 8, rx * .8, ry * .5, Math.round(n * .4 * thua), 14, 4.500, h + 19 + k), c2)).join(''), s);
  }
  /** Cây phượng: tán xoè rộng như cái ô, lá kim nhỏ; mùa hè phủ hoa đỏ từng chùm, thu đông treo quả khô. */
  const CUM = [[-62, -204, 62, 20], [58, -209, 66, 20], [-4, -224, 74, 22], [-104, -194, 32, 11], [104, -197, 34, 12]];
  function phuong(x, y, s, h) {
    const [c0, c1, c2] = mauLa('phuong'), hoa = CANH.mua === 'he', q = ngau(h);
    return G(x, y, p('M-11 0q7-44 4-94-4-46-44-92l5-5q32 26 42 56 2-40 8-74l7 2q-6 40-5 78 18-36 50-70l4 5Q18-150 9-86q-3 44 6 86z', '#7a6557', 1.6) + f('M2-6q-3-50 1-88 3-32 8-54-4 38-4 62-2 42 1 80z', '#998371')
      + CUM.map(([a, b, rx, ry], k) => f(rai(a, b + 5, rx, ry, 120, 9, 2.600, h + k), c0) + f(rai(a, b - 1, rx * .94, ry * .8, 110, 8, 2.200, h + 9 + k), c1) + f(rai(a - 5 * HUONG(), b - 7, rx * .75, ry * .5, 46, 8, 2, h + 19 + k), c2)
        + (hoa ? f(N(11, () => { const u = (q() - .5) * 1.7 * rx, w = (q() - .75) * 1.1 * ry; return rai(a + u, b - 4 + w, 9, 4.500, 8, 7, 2.600, Math.floor(q() * 9999)); }), k % 2 ? '#c93a27' : '#dd4a30') : CANH.mua === 'xuan' ? '' : l(`M${a - 18} ${b + 14}q-3 12 1 22M${a + 14} ${b + 16}q4 10 0 22`, 2.600, '#54402f'))).join(''), s);
  }
  /** Cây cau: thân thẳng có đốt, chòm lá cong. cao = chiều cao thân. */
  const LA_CAU = [[-2.900, 25], [-2.300, 27], [-1.700, 24], [-1.200, 25], [-.6, 27], [-.1, 25], [.35, 20], [2.800, 20]];
  const cau = (x, y, cao, c, c2) => G(x, y, f(`M-2.600 0l1-${cao}h3.200l1 ${cao}z`, '#a79b86') + l(N(Math.floor(cao / 9), (k) => `M-2.200-${6 + k * 9}h4.400`), .7, '#857a66') + f(`M-2-${cao}q-1-9 2-13 3 4 2 13z`, '#7d9a55')
    + f(LA_CAU.map(([a, d]) => motLa(0, -cao - 11, a, d, 4.500)).join(''), c) + f([[-2.600, 22], [-.9, 24], [-1.500, 18]].map(([a, d]) => motLa(0, -cao - 12, a, d, 3)).join(''), c2));
  /** Khóm tre: thân cong, lá nhỏ rủ; ghép nhiều khóm thành lũy tre làng. */
  const tre = (x, y, s, h, c, c2) => G(x, y, l('M-12 0q-2-40-20-66M-4 0q0-44-6-78M4 0q2-44 10-76M12 0q4-36 26-60', 2, c2) + f(rai(-22, -58, 20, 18, 46, 11, 2, h) + rai(2, -70, 22, 18, 50, 11, 2, h + 3) + rai(28, -54, 20, 17, 46, 11, 2, h + 5) + rai(0, -34, 30, 14, 40, 10, 2, h + 7), c), s);
  /** Bụi chuối: lá to, có gân. */
  const chuoiCay = (x, y, s) => G(x, y, f('M-4 0l1-44h6l1 44z', '#8fa35c') + [[-2.500, 44], [-1.950, 50], [-1.300, 48], [-.75, 46], [-.3, 38]].map(([a, d], k) => f(motLa(0, -42, a, d, 13), k % 2 ? '#6fa04c' : '#588a3f') + l(`M0-42L${so(Math.cos(a) * d * .92)} ${so(-42 + Math.sin(a) * d * .92)}`, .9, '#a9c777')).join(''), s);
  const co = (x, y, s) => G(x, y, f(N(9, (k) => motLa(-8 + k * 2, 0, -2.300 + k * .19, 9 + (k * 7) % 6, 1.500)), '#6b8f4a'), s || 1);
  /** Bóng nắng qua kẽ lá in trên sân (gốc cây x, y): mảng lá dẹt theo mặt đất, có lỗ nắng lọt. */
  function bongCay(x, y, rx, h) {
    if (!CO_NANG()) return mo_(e(x, y + 6, rx * .6, 12, BONG, 0), .13); // đêm, trời mưa, nhiều mây: bóng nhoè, nhỏ
    const dx = x + HUONG() * rx * .7;
    return mo_(f(rai(dx, y + 34, rx, 26, 210, 19, 6, h) + rai(dx + 20, y + 30, rx * .7, 15, 90, 24, 9, h + 2) + `M${x - 8} ${y}Q${so((x + dx) / 2)} ${y + 8} ${so(dx - 10)} ${y + 26}l22 0Q${so((x + dx) / 2 + 12)} ${y + 8} ${x + 9} ${y}z`, '#33261c'), .2);
  }

  // ══ CHI TIẾT DÙNG LẠI ══
  const bong = (x, y, rx, ry, a) => mo_(e(x, y, rx, ry, BONG, 0), a || .2);
  /** Vữa tróc lộ gạch, vệt nước mưa chảy, rêu chân tường: tường trường cũ nào cũng có. */
  const troc = (x, y, s) => G(x, y, f('M0 2q8-10 24-8 18-2 22 8 4 9-8 13-20 6-32 0Q-5 12 0 2z', '#d8c08c') + f('M4 3q8-7 20-6 15-1 18 6 3 7-7 10-16 4-27 0Q0 11 4 3z', '#b4674a') + l('M4 7h38M5 12h34M14-2v9M26-3v10M36-1v8M10 7v5M21 7v5M32 7v5M16 12v4M28 12v4', .9, '#d9b193'), s);
  const vetMua = (x1, x2, y, h, n) => { const q = ngau(h); return mo_(f(N(n, () => { const x = x1 + q() * (x2 - x1), w = 1.500 + q() * 3, d = 8 + q() * 26; return `M${so(x)} ${y}h${so(w)}l-${so(w * .4)} ${so(d)}z`; }), '#6b5a3a'), .16); };
  const reu = (x1, x2, y, h, n) => { const q = ngau(h); return mo_(f(N(n, () => { const x = x1 + q() * (x2 - x1), w = 8 + q() * 22; return `M${so(x)} ${y}q${so(w * .2)}-${so(3 + q() * 5)} ${so(w * .5)}-${so(2 + q() * 3)}t${so(w * .5)} ${so(3 + q() * 2)}z`; }), '#5f7a45'), .5); };
  /** Mái ngói: các hàng ngói xếp vảy, vài viên sậm, viên mới thay, rêu. x1..x2 mép dưới, dx = độ thu vào ở bờ nóc. */
  function maiNgoi(x1, x2, y1, y2, dx, h) {
    const q = ngau(h), n = Math.round((y2 - y1) / 8.500), hang = (k) => { const t = k / n; return [x1 + dx * (1 - t), x2 - dx * (1 - t), y1 + (y2 - y1) * t]; };
    let dam = '', nhat = '';
    for (let k = 1; k <= n; k++) { const [a, b, y] = hang(k), m = Math.round((b - a) / 26); for (let i = 0; i < m; i++) { const u = q(), v = `M${so(a + q() * (b - a - 14))} ${so(y - 8)}h11v6q-5.500 4-11 0z`; if (u < .3) dam += v; else if (u > .78) nhat += v; } }
    return f(`M${x1 + dx} ${y1}H${x2 - dx}L${x2} ${y2}H${x1}z`, '#b5553a') + f(dam, '#9a4330') + f(nhat, '#c96f4e')
      + l(N(n, (k) => { const [a, b, y] = hang(k + 1); return `M${so(a)} ${so(y - 2)}` + 'q5.500 4.500 11 0'.repeat(Math.floor((b - a) / 11)); }), .9, '#84382a')
      + mo_(f(N(9, () => { const [a, b, y] = hang(Math.floor(q() * n) + 1); return `M${so(a + q() * (b - a - 40))} ${so(y)}q6-8 16-6 12-3 18 5-16 4-34 1z`; }), '#5f6f3c'), .35)
      + R(x1 + dx - 4, y1 - 5, x2 - x1 - 2 * dx + 8, 7, '#d9c6a0', 1.2, 2) + R(x1 - 2, y2 - 2, x2 - x1 + 4, 5, '#8d4a34', 1);
  }
  /** Mặt sân lát theo phối cảnh, điểm tụ (vx, vy): ô xi măng sậm nhạt khác nhau. tu..den: khoảng bỏ trống (lòng đường). */
  function lat(vx, vy, y0, nen, dam, nhat, khe, h, tu, den) {
    const q = ngau(h), ys = [0, .06, .14, .25, .4, .6, .8, 1.050].map((t) => y0 + (430 - y0) * t), X = (xb, y) => so(vx + (xb - vx) * (y - vy) / (430 - vy));
    let a = '', b = '', doc = '', bac = '', gan = '';
    const nhin = (c, j) => (j < 3 ? tron(c, MAU_TROI(), .3 - j * .1) : tron(c, DEM() ? '#1c2a55' : '#5b4a3c', (j - 3) * (DEM() ? .13 : .075))); /* xa nhạt, gần đậm */
    for (let j = 0; j < ys.length - 1; j++) bac += R(-60, so(ys[j]), 1400, so(ys[j + 1] - ys[j]) + 1, nhin(nen, j), 0);
    for (let j = 0; j < ys.length - 1; j++) for (let k = -14; k < 24; k++) {
      const x0 = k * 92 + (j % 2) * 46, y1 = so(ys[j]), y2 = so(ys[j + 1]), u = q();
      if (tu != null && x0 + 92 > tu && x0 < den) continue;
      doc += `M${X(x0, y1)} ${y1}L${X(x0, y2)} ${y2}`; if (j > 3) gan += `M${X(x0, y1)} ${y1}L${X(x0, y2)} ${y2}`;
      const o1 = `M${X(x0, y1)} ${y1}H${X(x0 + 92, y1)}L${X(x0 + 92, y2)} ${y2}H${X(x0, y2)}z`;
      if (u < .16) a += o1; else if (u > .86) b += o1;
    }
    return bac + mo_(f(a, dam), .55) + mo_(f(b, nhat), .55) + l(gan, 1.9, tron(khe, '#5b4a3c', .25)) + l(ys.slice(1, -1).map((y) => `M-60 ${so(y)}h1400`).join('') + doc, .9, khe);
  }
  /** Bậc hè: mặt trên, mặt đứng tối hơn, bóng hắt xuống sân. */
  const he = (x1, x2, y, sau, cao, tren, dung) => f(`M${x1} ${y - sau}H${x2}l${sau * 1.4} ${sau}H${x1 - sau * 1.4}z`, tren) + R(x1 - sau * 1.4, y, x2 - x1 + sau * 2.8, cao, dung, 1.4) + mo_(f(`M${x1 - sau * 1.4} ${y + cao}h${x2 - x1 + sau * 2.8}l-10 9H${x1 - sau * 1.4 + 10}z`, BONG), .16);
  /** Cột hiên vuông: mặt sáng, cạnh khuất tối, chân cột quét sơn nâu. */
  const cot = (x, y, h) => R(x + 3, y, 6, h, '#3d4247', 1.1); /* 12/2026 trường hiện đại: cột thép mảnh */
  /** Mái bằng mỏng: tấm trắng, viền mép xám đậm, trần hiên ốp gỗ có nan và đèn âm trần. y: mép dưới tấm mái. */
  const maiBang = (x1, x2, y) => R(x1, y - 14, x2 - x1, 14, '#f7f5f0', 1.6) + R(x1, y - 16, x2 - x1, 4, '#3d4247', 0) + R(x1 + 6, y, x2 - x1 - 12, 8, '#b98552', 1.2) + l(N(Math.floor((x2 - x1 - 12) / 9), (k) => `M${x1 + 10 + k * 9} ${y}v8`), .7, '#8f6440') + N(Math.floor((x2 - x1) / 120), (k) => R(x1 + 56 + k * 120, y + 7, 10, 2.5, DEM() ? '#fff3d6' : '#f2efe6', 0));
  /** Mặt trên của mái bằng (tầm mắt cao hơn mái nên thấy được), gờ sau, bồn nước, cục nóng máy lạnh: dãy nhà thành khối, không còn là tấm bìa. */
  const matMai = (x1, x2, y) => f(`M${x1 + 26} ${y - 11}H${x2 - 26}L${x2} ${y}H${x1}z`, '#d5d8d6') + R(x1 + 26, y - 14, x2 - x1 - 52, 4, '#b9bec0', 0) + mo_(f(`M${x1 + 26} ${y - 10}H${x2 - 26}l5 4H${x1 + 20}z`, BONG), .16)
    + [150, 420, 850, 1160].map((x) => R(x, y - 20, 26, 15, '#c4cacd', .9) + R(x + 26, y - 20, 7, 15, '#8e979c', 0) + l(`M${x + 4} ${y - 16}h18M${x + 4} ${y - 12}h18`, .8, '#8e979c')).join('');
  /** Lối đi lát đá giữa sân, hai mép chụm về cổng: đường dẫn mắt vào sâu. (640, 110) là điểm tụ của cả sân. */
  const TU_X = 640, TU_Y = 110, px = (xb, y) => so(TU_X + (xb - TU_X) * (y - TU_Y) / (430 - TU_Y));
  function loiDi(y0, r) {
    const dai_ = (a, b, y1, y2) => `M${px(a, y1)} ${y1}H${px(b, y1)}L${px(b, y2)} ${y2}H${px(a, y2)}z`, ys = [y0, 281, 290, 301, 315, 333, 356, 386, 440];
    return ys.slice(0, -1).map((y, j) => f(dai_(TU_X - r, TU_X + r, y, ys[j + 1]), tron(j % 2 ? '#efe6d5' : '#e4d9c4', j < 3 ? MAU_TROI() : DEM() ? '#3f4a63' : '#5b4a3c', j < 3 ? .24 - j * .08 : (j - 3) * .06))).join('')
      + f(dai_(TU_X - r - 13, TU_X - r, y0, 440) + dai_(TU_X + r, TU_X + r + 13, y0, 440), '#94735a') + l([-.5, 0, .5].map((k) => `M${px(TU_X + r * k, y0)} ${y0}L${px(TU_X + r * k, 440)} 440`).join(''), 1, '#b5a58c');
  }
  /** Khối nhà nhiều tầng phía sau: mặt trước và mặt bên chạy về điểm tụ, tầng tầng cửa kính; đêm có vài phòng sáng đèn. ben: 1 thấy mặt phải, -1 thấy mặt trái. */
  function khoiLop(x1, x2, top, n, ben, h) {
    const q = ngau(h), K = .8, xm = ben > 0 ? x2 : x1, xs = so(TU_X + (xm - TU_X) * K), ys = (y) => so(TU_Y + (y - TU_Y) * K), cao = (128 - top) / n, o = (x2 - x1) / Math.round((x2 - x1) / 24);
    let v = f(`M${x1} ${top}H${x2}V130H${x1}z`, '#f1f0ea') + f(`M${xm} ${top}L${xs} ${ys(top)}V130H${xm}z`, '#a9b0b1'), den = '', kinh = '', kb = '';
    for (let k = 0; k < n; k++) { const y = top + k * cao + 6, c = cao - 11;
      kb += `M${so(xm + (xs - xm) * .18)} ${so(y + (ys(y) - y) * .18)}L${so(xm + (xs - xm) * .86)} ${so(y + (ys(y) - y) * .86)}V${so(y + c + (ys(y + c) - y - c) * .86)}L${so(xm + (xs - xm) * .18)} ${so(y + c + (ys(y + c) - y - c) * .18)}z`;
      for (let x = x1 + 4; x < x2 - o + 6; x += o) { const d = `M${so(x)} ${so(y)}h${so(o - 5)}v${so(c)}h${so(5 - o)}z`; if (DEM() && q() < .42) den += d; else kinh += d; } }
    v += f(kinh, '#7f9fae') + f(kb, '#6f8894') + f(Array.from({ length: n }, (_, k) => `M${x1 - 3} ${so(top + k * cao + cao - 5)}H${x2 + 3}v3H${x1 - 3}z`).join(''), '#c3c3bb') + f(`M${x1 - 6} ${top - 5}H${x2 + 6}v5H${x1 - 6}z`, '#5b646a') + f(`M${xm + ben * 6} ${top - 5}L${xs + ben * 2} ${so(ys(top - 5))}v4L${xm + ben * 6} ${top}z`, '#454d53');
    return nhat_(v, DEM() ? .16 : .34) + (den ? sang(f(den, '#c9a35c')) : '');
  }
  /** Lam gỗ đứng trên mảng tường trắng. */
  const lamGo = (x1, x2, y1, y2) => R(x1, y1, x2 - x1, y2 - y1, '#a8744a', 0) + N(Math.floor((x2 - x1) / 7), (k) => R(x1 + 1 + k * 7, y1, 4, y2 - y1, k % 3 ? '#c48d5a' : '#b47e4e', 0)) + l(`M${x1} ${y1}h${x2 - x1}M${x1} ${y2}h${x2 - x1}`, 1.1, '#5d3d26');
  const laco = (x, y, cao, s) => G(x, y, R(-2.500, -cao, 5, cao, '#b3bcc2', 1.4) + e(0, -cao - 3, 4, 3.600, '#d9b54a', 1.2) + `<g class="sn-co">${p(`M3-${cao - 4}q16-7 32 0t31-1l-1 43q-15 6-31 0t-31 1z`, '#da251d', 1.4) + f(`M35-${cao - 4}q8 3 15 2.600l-1 43q-7-.6-14-2.600z`, '#b91d17') + SAO(34, -cao + 25, 12)}</g>` + l(`M2.500-${cao - 2}V-14`, .7, '#e8ecee'), s);

  // ══ TRỜI VÀ LÀNG XA ══ lớp trôi chậm nhất, không viền, ngả màu trời
  const mayMau = (x, y, sc, c1, c2) => G(x, y, f('M-10 0q4-9 18-8 6-13 24-12 12-11 30-2 16-5 24 6 18-2 22 8 12 1 14 8z', c1) + f('M-10 0q30-5 60-3 40-4 72 3-30 4-66 3T-10 0z', c2), sc);
  function troi() {
    const dem = DEM(), xam = XAM(), nhieu = xam || CANH.troi === 'may', chieu = CANH.buoi === 'chieu';
    const c1 = dem ? '#34445f' : xam ? '#9aa9b1' : nhieu ? '#e6edf0' : chieu ? '#fbeacb' : '#f6fbfa', c2 = dem ? '#2b3a54' : xam ? '#8797a0' : nhieu ? '#cfdbe0' : chieu ? '#eec79a' : '#dcecee';
    let v = R(-60, 0, 1400, 440, MAU_TROI(), 0);
    if (CO_NANG()) v += f('M-60 92q200-16 420-6t460-4 520 4V440H-60z', chieu ? '#f8e3c2' : '#d3ecea'); // chân trời sáng hơn
    if (dem && !xam) v += N(26, (k) => e((k * 157) % 1380 - 50, 6 + (k * 41) % 76, k % 4 ? .9 : 1.500, k % 4 ? .9 : 1.500, '#f4ead2', 0));
    // mặt trời theo buổi; tối là trăng khuyết (Trung thu thì trăng rằm to)
    if (CO_NANG()) { const [sx, sy] = CANH.buoi === 'sang' ? [236, 46] : CANH.buoi === 'trua' ? [1010, 22] : [1108, 62]; v += e(sx, sy, 15, 15, chieu ? '#ef7f3a' : '#ffe38a', 0); }
    if (dem && !nhieu) v += sang(CANH.dip === 'trungthu' ? e(1040, 40, 21, 21, '#f8e9b0', 0) + e(1033, 35, 5, 3.500, '#e6d390', 0) + e(1047, 46, 4, 3, '#e6d390', 0) : f('M1036 27a13 13 0 1 0 12 19 11 11 0 0 1-12-19z', '#f4ead2'));
    const ds = [[70, 40, 1], [470, 28, .8], [880, 46, 1.150], [1200, 26, .8]];
    return v + (nhieu ? ds.concat(ds.map(([x, y, s]) => [x + 170, y - 4, s * 1.200])) : ds).map(([x, y, s]) => mayMau(x, y, s, c1, c2)).join('');
  }
  const nhat_ = (v, a) => doiMau(v, MAU_TROI(), a);
  const nui = () => nhat_(f('M-60 110q60-34 108-30 40-34 86-20 50 8 92 38 60-22 120-8 70-6 130 20H-60z', '#6f9a94'), .62) + nhat_(f('M700 112q70-40 130-24 46-38 104-22 60-10 104 22 60-30 130-14 80-10 180 38z', '#6f9a94'), .56) + nhat_(f('M-60 122q160-34 330-18 190-12 330 4 210-22 380-8 200-12 360 8V170H-60z', '#6f9f6a'), .42);
  const DIEU = (x, y) => l(`M${x} ${y + 8}q-30 40-84 66`, .7, '#8a8f90') + f(`M${x} ${y - 11}l8 11-8 12-8-12z`, '#d9503a') + f(`M${x} ${y - 11}v23l-8-12z`, '#f0c24a') + l(`M${x} ${y + 12}q6 8 0 14t2 12`, 1.200, '#d9503a');
  const hangCau = (ds) => ds.map(([x, y, c]) => cau(x, y, c, '#5c8f46', '#7dae58')).join('');
  function xaSan() {
    return troi() + nui()
      + nhat_([[40, 1], [116, 1.150], [420, 1], [520, 1.100], [830, 1.200], [900, 1], [1180, 1.100], [1262, 1.200]].map(([x, s], k) => tre(x, 138, s, 40 + k, '#5f8f4a', '#8c9a58')).join(''), .34)
      + nhat_(f('M176 120l30-20h58l28 20zM940 118l34-22h60l30 22z', '#a8583f') + R(184, 120, 100, 30, '#e8dcc0', 0) + R(950, 118, 106, 30, '#e8dcc0', 0), .36) // nhà ngói trong làng
      + nhat_(hangCau([[460, 150, 92], [484, 150, 108], [508, 150, 84], [860, 150, 98], [886, 150, 84]]), .22)
      + khoiLop(150, 452, 38, 3, 1, 71) + khoiLop(838, 1172, 26, 3, -1, 77)
      + (CO_NANG() && CANH.buoi !== 'trua' ? DIEU(780, 44) : '')
      // sau trường, nhìn qua lối thông giữa hai dãy: vườn trường có bụi chuối, bể nước, tường rào
      + nhat_(R(540, 150, 200, 92, '#7fae6a', 0) + tre(580, 236, 1, 81, '#5f8f4a', '#8c9a58') + tre(700, 236, 1.100, 84, '#5f8f4a', '#8c9a58'), .24)
      + R(520, 222, 240, 16, '#d9bd80', 0) + R(520, 219, 240, 4, '#efdcab', 0) + R(500, 238, 280, 40, '#a9a177', 0) + f('M520 246q60-6 110 0t130-2v30H520z', '#b9b08a')
      + chuoiCay(612, 246, .8) + chuoiCay(686, 244, .7) + R(650, 232, 24, 14, '#b7b1a2', 0) + R(648, 230, 28, 4, '#d4cfc2', 0) + R(652, 233, 20, 2, '#7fa9b5', 0);
  }
  /** Nhà ống mỗi nhà một màu: ban công, mái che, bồn nước, sân thượng có chậu cây. Mép dưới y=200 (khuất sau tường rào). */
  const nhaOng = (x, w, cao, mau, kieu) => {
    const y = 200 - cao, rong = so(w * .34), x2 = so(x + 8 + w * .42);
    return R(x, y, w, cao, mau, 0) + mo_(R(x + w - 6, y, 6, cao, BONG, 0), .12) + R(x - 2, y - 4, w + 4, 5, '#f1e9d8', 0)
      + N(Math.floor(cao / 34), (t) => { const yy = y + 8 + t * 34, sg = DEM() && (x + t) % 3; return (sg ? sang(R(x + 6, yy, rong, 18, '#f4c767', 0)) : R(x + 6, yy, rong, 18, '#5f7d86', 0)) + R(x2, yy, rong, 18, '#5f7d86', 0) + (t % 2 === kieu % 2 ? R(x - 2, yy + 18, w + 4, 3, '#d8cdb8', 0) + l(N(Math.floor(w / 5), (i) => `M${x + 1 + i * 5} ${yy + 11}v8`) + `M${x - 1} ${yy + 11}h${w + 2}`, .9, '#8b8f8c') : f(`M${x - 3} ${yy + 1}h${so(w * .4)}l3-7H${x}z`, kieu % 2 ? '#4f8f7c' : '#b8573f')); })
      + (kieu === 0 ? R(x + 8, y - 20, 18, 12, '#c9d0d3', 0, 4) + l(`M${x + 11} ${y - 8}v5M${x + 23} ${y - 8}v5`, 1.400, '#8b9296') : kieu === 1 ? f(`M${x - 3} ${y - 4}l8-12h${w - 10}l8 12z`, '#a9523b') : R(x + 4, y - 14, w - 22, 10, '#d9c8a6', 0) + f([0, 1, 2].map((i) => `M${x + w - 16 + i * 5} ${y - 4}q-3-9 0-12 3 5 1 12z`).join(''), '#6b9a4f'));
  };
  const NHA = [[-58, 46, 120, '#d9c3a0', 0], [-12, 40, 92, '#a9c4bd', 1], [28, 44, 134, '#e3b98f', 2], [72, 38, 104, '#cfd6c4', 0], [110, 48, 86, '#d7a48f', 1], [158, 42, 122, '#e8d9a8', 2], [200, 46, 96, '#b5c7d1', 0], [1030, 44, 100, '#e8d9a8', 1], [1074, 40, 130, '#c9d3c0', 0], [1114, 46, 92, '#dca98d', 2], [1160, 42, 118, '#b5c7d1', 1], [1202, 46, 100, '#e3c48f', 0], [1248, 44, 128, '#cfc3b0', 2], [1292, 44, 98, '#d7a48f', 1]];
  /** Phố ngoài cổng; giữa là sân trường nhìn qua cổng mở. */
  function xaCong() {
    return troi() + nui() + nhat_(NHA.map((n) => nhaOng(...n)).join(''), DEM() ? .1 : .3)
      + nhat_(hangCau([[300, 190, 122], [322, 190, 100], [960, 190, 116]]), .2)
      // dãy lớp trong trường
      + nhat_(R(350, 136, 580, 12, '#f7f5f0', 0) + R(350, 134, 580, 3, '#3d4247', 0) + R(362, 148, 556, 84, '#f4f2ec', 0) + mo_(R(362, 148, 556, 8, '#b98552', 0), .9) + R(362, 222, 556, 10, '#4b5056', 0)
        + N(12, (k) => (k === 5 || k === 6 ? '' : (DEM() && k % 3 !== 1 ? sang(R(372 + k * 46, 162, 34, 50, '#f4c767', 0)) : R(372 + k * 46, 162, 34, 50, '#9fb2ba', 0)) + l(`M${372 + k * 46} 162h34v50h-34zM${389 + k * 46} 162v50`, 1.4, '#3d4247') + R(408 + k * 46, 160, 8, 62, '#b98552', 0)))
        + R(606, 150, 68, 82, '#fbfaf6', 0) + R(614, 168, 52, 64, '#a9b98a', 0), .16)
      // sân trong nhìn qua cổng: mặt sân, cột cờ, hai tán cây, các bạn đứng xa
      + f('M480 232h320l40 44H440z', '#c7b8a0') + l('M600 232l-40 42M680 232l40 42M470 250h340', 1, '#b1a188')
      + G(566, 236, R(-2, -44, 4, 46, '#7d6250', 0) + f(rai(0, -56, 34, 16, 110, 11, 4, 5), mauLa('bang')[1]))
      + G(716, 238, R(-2, -44, 4, 46, '#7a6557', 0) + f(rai(0, -56, 32, 16, 120, 8, 2.500, 8), mauLa('phuong')[1]) + (CANH.mua === 'he' ? f(rai(0, -61, 28, 11, 50, 7, 2.500, 9), '#dd4a30') : ''))
      + laco(640, 244, 124, .72)
      + [[592, 246, '#22406f'], [602, 247, '#22406f'], [690, 248, '#2f7fc4']].map(([x, y, c]) => e(x, y - 17, 3, 3.200, '#3a2c24', 0) + R(x - 3, y - 14, 6, 7, '#fdfdfb', 0) + R(x - 3, y - 7, 6, 6, c, 0)).join('');
  }

  // ══ DỊP LỄ ══
  const CO3 = ['#da251d', '#f2c14f', '#2f7fc4'];
  const chuoi = (x1, x2, y, n, mau) => l(`M${x1} ${y}Q${(x1 + x2) / 2} ${y + 16} ${x2} ${y}`, 1.4, '#6b5a44') + N(n, (k) => { const t = (k + .5) / n, x = so(x1 + (x2 - x1) * t), yy = so(y + 32 * t * (1 - t) + 1); return p(`M${x - 6} ${yy}h12l-6 11z`, mau[k % mau.length], 1); });
  const den = (x, y) => l(`M${x} ${y - 14}v10`, 1.4, '#6b5a44') + (DEM() ? sang(mo_(e(x, y + 6, 20, 22, '#ff9a4a', 0), .25) + e(x, y + 6, 10, 12, '#ef4a32', 0)) : e(x, y + 6, 10, 12, '#d9352b', 1.4)) + l(`M${x - 5} ${y - 3}q-4 9 0 18M${x} ${y - 5}v22M${x + 5} ${y - 3}q4 9 0 18`, .7, '#8f1f18') + R(x - 6, y - 6, 12, 3, '#f2c14f', .8) + R(x - 6, y + 17, 12, 3, '#f2c14f', .8) + l(`M${x} ${y + 20}v8M${x - 2} ${y + 20}v6M${x + 2} ${y + 20}v6`, 1, '#f2c14f');
  /** Đèn ông sao: khung tre năm cánh trong vòng tròn, dán giấy bóng kính. */
  const ongsao = (x, y, c) => { const sao = SAO(x, y + 2, 16).replace('#ffd23f', c); return l(`M${x} ${y - 22}v8`, 1.4, '#6b5a44') + e(x, y + 2, 17, 17, 'none', 1.6) + (DEM() ? sang(mo_(e(x, y + 2, 25, 25, '#ffd96b', 0), .25) + sao) : sao) + e(x, y + 2, 3.400, 3.400, '#fff3c0', .8); };
  const bangron = (x, y, w, chuTxt, mau, chuMau) => l(`M${x - w / 2} ${y + 2}l-14-8M${x + w / 2} ${y + 2}l14-8`, 1.2, '#6b5a44') + p(`M${x - w / 2} ${y}q${w / 4} 4 ${w / 2} 4t${w / 2}-4v22q-${w / 4} 4-${w / 2} 4t-${w / 2}-4z`, mau, 1.4) + chu(x, y + 19, 12.500, chuTxt, chuMau || '#ffe28a', 800);
  /** Cành đào, chậu mai, chậu hoa: cành gầy, hoa rải trên cành. */
  const chauHoa = (x, y, hoa) => p(`M${x - 15} ${y - 2}l4 20h22l4-20z`, '#a9513a', 1.4) + R(x - 17, y - 5, 34, 5, '#c0684c', 1.200) + l(`M${x} ${y - 4}q-4-20 2-34M${x - 1} ${y - 16}q-12-6-16-20M${x} ${y - 20}q10-6 16-18M${x + 1} ${y - 30}q-8-8-6-18M${x + 2} ${y - 34}q8-6 8-16`, 1.500, '#6b4a3c') + f(rai(x, y - 38, 19, 16, 10, 5, 1.600, 12), '#7fae5a') + f(rai(x - 12, y - 32, 11, 9, 16, 5, 2.600, 3) + rai(x + 12, y - 34, 11, 10, 18, 5, 2.600, 7) + rai(x, y - 48, 13, 9, 18, 5, 2.600, 9), hoa);
  /** Trang trí theo dịp, treo dưới mái hiên (khu sân) hoặc trước cổng (khu cổng). */
  function dipSan() {
    const hien = [240, 468, 812, 1040];
    switch (CANH.dip) {
      case 'tet': return hien.map((x) => den(x, 162)).join('') + chauHoa(556, 264, '#f0a3b6') + chauHoa(790, 264, '#f2c14f');
      case 'khaigiang': return chuoi(20, 506, 142, 24, CO3) + chuoi(774, 1260, 142, 24, CO3);
      case 'trungthu': return hien.map((x, k) => ongsao(x, 172, ['#da251d', '#f2c14f'][k % 2])).join('');
      case 'nhagiao': return chauHoa(556, 264, '#e9879c') + chauHoa(790, 264, '#f2c14f');
      default: return '';
    }
  }
  /** Băng rôn căng ngang trước cột cờ (vẽ sau cột để chữ không bị cắt). */
  const BANG_SAN = { tet: [170, 'CHÚC MỪNG NĂM MỚI', '#c8402f'], khaigiang: [196, 'CHÀO MỪNG NĂM HỌC MỚI', '#c8402f'], nhagiao: [232, 'CHÀO MỪNG NGÀY NHÀ GIÁO 20-11', '#2f6f9e', '#fff'] };
  const bangSan = () => { const b = BANG_SAN[CANH.dip]; return b ? bangron(640, 172, ...b) : ''; };
  function dipCong() {
    switch (CANH.dip) {
      case 'tet': return den(552, 166) + den(728, 166) + chauHoa(486, 272, '#f0a3b6') + chauHoa(794, 272, '#f2c14f');
      case 'khaigiang': return chuoi(-20, 498, 150, 22, CO3) + chuoi(782, 1300, 150, 22, CO3) + bangron(640, 150, 208, 'CHÀO MỪNG NĂM HỌC MỚI', '#c8402f');
      case 'trungthu': return ongsao(556, 176, '#da251d') + ongsao(724, 176, '#f2c14f');
      case 'nhagiao': return bangron(640, 150, 190, 'CHÀO MỪNG 20-11', '#2f6f9e', '#fff');
      default: return '';
    }
  }
  /** Mặt đất: vũng nước khi mưa, lá rụng mùa thu và đông, cánh hoa mùa xuân, cánh phượng mùa hè. Lá dày quanh gốc cây, thưa dần ra giữa sân. */
  function datMua(goc) {
    let v = '';
    if (XAM()) v += [[220, 372, 52], [760, 404, 60], [1090, 356, 44]].map(([x, y, r]) => f(`M${x - r} ${y}q${so(r * .3)}-${so(r * .2)} ${so(r * .9)}-${so(r * .16)}t${so(r * 1.1)} ${so(r * .1)}q-${so(r * .2)} ${so(r * .2)}-${r} ${so(r * .18)}t-${r}-${so(r * .12)}z`, '#8fa3ac') + l(`M${so(x - r * .5)} ${y - 2}h${so(r * .45)}M${so(x + r * .1)} ${y + 3}h${so(r * .3)}`, 1.400, '#c9d8de')).join('');
    const la = { thu: ['#c9962f', '#b27a28'], dong: ['#b4502c', '#86351f'], xuan: ['#eea3b4', '#8fb065'], he: ['#c93a27', '#dd4a30'] }[CANH.mua], q = ngau(77);
    const rung = (g, n) => N(n, () => { const x = g + (q() + q() + q() - 1.500) * 190, y = 286 + q() * 128; return motLa(x, y, q() * 6, 5 + q() * 5 * (.6 + (y - 286) / 200), 2.400); });
    return v + goc.map((g, k) => f(rung(g, 34), la[k % 2]) + f(rung(g, 22), la[(k + 1) % 2])).join('');
  }

  // ══ SÂN TRƯỜNG ══ hai dãy lớp cấp bốn, giữa là lối thông ra vườn sau, 4 phòng chức năng
  /** Vị trí, màu nhận diện của từng phòng (arena-san.js dùng chung để đặt chỗ bấm, cửa sáng, khoá). */
  const PHONG = {
    lop: { x: 145, mau: '#b8402f', ten: 'LỚP HỌC' },
    tin: { x: 375, mau: '#2c6da3', ten: 'PHÒNG TIN HỌC' },
    tv: { x: 905, mau: '#3b8156', ten: 'THƯ VIỆN' },
    tt: { x: 1135, mau: '#7d4a8c', ten: 'TRUYỀN THỐNG' },
  };
  const XANH = '#4c8a77', XANH_D = '#386b5c', XANH_S = '#6ba793';
  /** Cánh cửa chớp gỗ sơn xanh. */
  const chop = (x, y, w, h) => R(x, y, w, h, XANH, 1.2) + l(N(Math.floor((h - 6) / 4.500), (k) => `M${x + 2.500} ${so(y + 5 + k * 4.500)}h${w - 5}`), 1, XANH_D) + l(`M${x + 2} ${y + 2.500}h${w - 4}`, .9, XANH_S);
  /** Trong phòng nhìn qua cửa sổ 64×46 (x-84, 199): có các bạn đang học, không phải phòng trống. */
  const dauHs = (x, y, c) => e(x, y, 5.500, 6, c || '#33261f', 0) + f(`M${x - 8} ${y + 14}q0-9 8-9t8 9z`, '#f4f4ee') + f(`M${x - 3.500} ${y + 5}h7l-3.500 4z`, '#d63a2f');
  const RUOT = {
    lop: (x) => R(x - 80, 203, 56, 24, '#2f5d46', 1) + l(`M${x - 75} 209h20M${x - 75} 214h34M${x - 75} 219h16`, 1.100, '#e8f0e8') + dauHs(x - 72, 231) + dauHs(x - 52, 230, '#4a3126') + dauHs(x - 33, 231),
    tin: (x) => N(2, (k) => G(x - 68 + k * 32, 236, R(-13, -30, 26, 18, '#33424f', 1, 1.500) + R(-11, -28, 22, 14, '#7cc4e2', 0) + f('M-8-25h9v2.500h-9zM-8-20.500h13v2.500h-13z', '#e9f7fd'))) + R(x - 84, 227, 64, 4, '#a8754a', 0) + dauHs(x - 68, 232) + dauHs(x - 36, 231, '#4a3126'),
    tv: (x) => N(2, (r) => R(x - 83, 215 + r * 22, 62, 3, '#a8754a', 0) + N(10, (k) => { const cao = 14 - (k * 7 + r * 3) % 5; return R(so(x - 82 + k * 6.100), 215 + r * 22 - cao, 5.200, cao, ['#b5432f', '#3a78a8', '#4a8a5c', '#cf9a35', '#76608c', '#d8cbb0'][(k * 5 + r) % 6], 0); })) + dauHs(x - 34, 231, '#4a3126'),
    // mặt trống đồng, cờ, khung ảnh
    tt: (x) => e(x - 64, 221, 15, 15, '#a9793a', 1) + e(x - 64, 221, 11, 11, 'none', .8) + e(x - 64, 221, 7, 7, 'none', .8) + SAO(x - 64, 221, 5).replace('#ffd23f', '#e9c67a') + R(x - 44, 203, 20, 14, '#da251d', .8) + SAO(x - 34, 210, 4) + R(x - 44, 222, 20, 14, '#f4ead2', .9) + f(`M${x - 42} 234l6-6 4 3 4-5 4 8z`, '#7d9a6a') + R(x - 84, 239, 64, 6, '#7a5a3a', 0),
  };
  function phong(id, mo) {
    const { x, mau, ten } = PHONG[id], K = '#33383d', kinh = (x1, y1, w, h) => mo_(f(`M${x1 + w * .15} ${y1}h${w * .22}l${-w * .3} ${h}h${-w * .07}z`, '#ffffff'), .22);
    // 12/2026 trường hiện đại: cửa sổ kính lớn khung nhôm (thấy các bạn trong phòng), cửa kính hai cánh trượt
    return (DEM() ? sang(R(x - 92, 164, 80, 86, '#f2c765', 0)) : R(x - 92, 164, 80, 86, '#d6dde0', 0)) + RUOT[id](x) + kinh(x - 92, 164, 80, 86)
      + R(x - 92, 164, 80, 86, 'none', 2.4) + l(`M${x - 52} 164v86M${x - 92} 186h80`, 2, K) + R(x - 94, 250, 84, 4, '#3d4247', 0)
      + (mo ? (DEM() ? sang(R(x + 10, 164, 54, 98, '#e9b957', 0)) : R(x + 10, 164, 54, 98, '#6b5a4a', 0) + f(`M${x + 22} 262v-36h26v36z`, '#7d6a58')) + mo_(R(x + 10, 164, 10, 98, '#cfe0e6', 0), .7) + mo_(R(x + 54, 164, 10, 98, '#cfe0e6', 0), .7)
        : R(x + 10, 164, 54, 98, '#cfdde2', 0) + kinh(x + 10, 164, 54, 98) + l(`M${x + 37} 186v76M${x + 33} 216v16M${x + 41} 216v16`, 1.6, K))
      + R(x + 10, 164, 54, 98, 'none', 2.4) + l(`M${x + 10} 186h54`, 1.8, K)
      // biển tên phòng treo hai móc dưới mái
      + l(`M${x - 66} 146v6M${x + 66} 146v6`, 1.400, '#6b6f73') + R(x - 79, 152, 158, 27, mau, 1.4, 1.500) + chu(x, 171.500, ten.length > 10 ? 16 : 17.500, ten, '#ffffff', 800) + mo_(R(x - 77, 179, 158, 4, BONG, 0), .18);
  }
  const TRONG = G(744, 280, l('M-19 0l6-24M19 0l-6-24M-15-8h30', 4, '#7a5238') + `<g class="sn-trong">${p('M-20-52q-8 16 0 33h40q8-17 0-33z', '#a93c2a', 1.600)}${l('M-11-52q-5 16 0 33M0-52v33M11-52q5 16 0 33', .9, '#7d2a1d')}${e(0, -52, 20, 6.500, '#ecd9b0', 1.600)}${l('M-21.500-45q21 8 43 0M-21.500-26q21 8 43 0', 1.300, '#e0b04c')}</g>` + l('M13-58l14-9', 2.200, '#8a5d38'));
  const DIEU5 = G(742, 170, R(-32, 0, 64, 44, '#f7efd8', 1.2) + R(-32, 0, 64, 17, '#b8342a', 0) + chu(0, 7.600, 7, '5 ĐIỀU BÁC HỒ', '#ffe28a', 800) + chu(0, 15, 7, 'DẠY THIẾU NHI', '#ffe28a', 800) + l(N(5, (k) => `M-27 ${21.5 + k * 4.5}h${[46, 52, 40, 50, 44][k]}`), 1.300, '#8a7358'));
  const BANGTIN = G(548, 300, bong(6, 2, 52, 5) + R(-38, -98, 4, 98, '#3d4247', 1.2) + R(34, -98, 4, 98, '#3d4247', 1.2) + R(-46, -96, 92, 56, '#b98552', 1.6, 1) + R(-41, -91, 82, 46, '#3a6b52', 1)
    + R(-36, -87, 23, 17, '#f7f0dc', .8) + R(-8, -86, 19, 25, '#f0cf7a', .8) + R(16, -87, 20, 15, '#dbe9ee', .8) + `<g transform="rotate(-4)">${R(-31, -67, 21, 15, '#f0b09c', .8)}</g><g transform="rotate(3)">${R(12, -68, 20, 14, '#f7f0dc', .8)}</g>` + l('M-32-82h15M-32-78h11M-32-74h13M-4-81h11M-4-76h11M-4-71h8M20-82h12M20-78h9', .8, '#8a7a5a')
    + R(-54, -104, 108, 6, '#3d4247', 1.200) + R(-24, -98, 48, 10, '#2c6490', 0) + chu(0, -90.500, 8, 'BẢNG TIN', '#ffffff', 800));
  /** Dép xếp trước cửa phòng máy: vào Phòng Tin học thì để dép ở ngoài. */
  const dep = (x, y, c) => e(x, y, 2.200, 4.200, c, .7) + e(x + 5.500, y, 2.200, 4.200, c, .7) + l(`M${x - 1.500} ${y - 1}l1.500-2 1.500 2M${x + 4} ${y - 1}l1.500-2 1.500 2`, .8, '#fff');
  /** Ô ăn quan vẽ phấn trên sân, có sỏi; ô lò cò. */
  const O_AN_QUAN = (x, y) => G(x, y, l('M-34-7H30L38 7H-42zM-19-7l-5 14M-5-7l-3 14M10-7l1 14M-38 0H34M-34-7q-18 1-20 8 2 6 12 6M30-7q18 0 24 7 0 6-16 7', 1.500, '#fbf7ea') + [[-30, -4], [-18, 3], [-13, -3], [0, 4], [3, -3], [18, 3], [22, -4], [-47, 1], [45, 1]].map(([a, b]) => e(a, b, 1.800, 1.200, '#6d6a62', 0) + e(a + 3, b + 1.500, 1.600, 1.100, '#8d887c', 0)).join(''));
  const LO_CO = (x, y) => l(`M${x} ${y}h30l4 11h-36zM${x - 2} ${y + 11}l-18 0-5 13h76l-7-13h-10M${x + 15} ${y + 11}l1 13M${x - 5} ${y + 24}h42l5 15h-50z`, 1.300, '#efe9da');
  /** Góc cầu lông: vạch sơn trên sân, lưới thấp căng giữa Nam và Bống. */
  const SAN_CAU = (x, y) => G(x, y, f('M-88-13H88L102 15H-102z', '#4c8a72', 0) + l('M-88-13H88L102 15H-102zM-36-13l-6 28M36-13l6 28M-95 1h56M39 1h56', 1.500, '#fbf7ea')
    + f('M-3-46L4-24V-4L-3-26z', 'rgba(40,48,52,.45)', 0) + l('M-3-13v-34M4 15v-40', 2.400, '#e6e9e8') + l('M-3-46L4-24', 2.600, '#fff'));
  /** Góc bóng rổ: nền sơn, cột, bảng, vành rổ nhìn nghiêng. Góc nhảy dây: cọc gỗ và sợi dây chùng tới tay Vy. */
  const SAN_RO = (x, y) => G(x, y, f('M-66-16H62L70 18H-78z', '#5b8499', 0) + f('M10-8H64l4 16H8z', '#c08457', 0) + l('M-66-16H62L70 18H-78zM10-8H64M8 8h60M14-13q-46 14-4 27', 1.500, '#fbf7ea') + e(-34, 6, 5.500, 5.500, '#d6702f', 1.100) + l('M-39 6h11M-34 .5v11', .8, '#5a3018') + R(54, -2, 22, 6, '#3f5f73', 1.2) + l('M66-1V-92M66-90l-14-6', 4, '#356a7c') + p('M52-116l6 4v32l-6-4z', '#f7f5ee', 1.400) + l('M55-94h-17', 2.400, '#e0602a') + e(38, -94, 9, 2.800, 'none', 2) + l('M30-93l3 14M36-91l-1 14M42-91l0 14M46-93l-3 14', .9, '#fff'));
  const GOC_DAY = l('M270 374V336', 5, '#8a6438') + l('M270 342Q300 398 338 348', 2.600, '#d8562c');
  /** Trong sân (12/2026, trước ở ngoài cổng): khung thành nhỏ và quả bóng; đường chạy 2 làn, mỗi làn 2 rào thấp. */
  const GON = (x, y) => G(x, y, mo_(l(N(11, (k) => `M${-40 + k * 8}-40l${so(.6 * (k - 5))} 32`) + N(5, (k) => `M-44 ${-34 + k * 7}h88`), .8, '#fff'), .8) + l('M-46 0v-42H46V0', 3.600, '#fdfcf6') + e(20, 16, 5.500, 5.500, '#f6f5ee', 1.200) + e(20, 16, 2, 2, '#2a2e34', 0));
  const RAO = (x, y) => G(x, y, l('M-19 0v-18M19 0v-18', 2.600, '#efece0') + R(-21, -20, 42, 7, '#f6f4ea', 1.1) + N(3, (k) => R(-21 + k * 14, -20, 7, 7, '#2f6f9e', 0)));
  const DUONG_CHAY = l('M813 338V404M858 338V404M903 338V404M813 404h90', 1.6, '#fbf7ea') + RAO(836, 358) + RAO(880, 358) + RAO(836, 384) + RAO(880, 384);
  const SAN = '#c9bba3'; // màu mặt sân xi măng
  const GOC = [[284, 296], [1046, 296]]; // gốc cây bàng, gốc cây phượng
  function san(mo) {
    const m = mo || {}, COTX = [14, 254, 488, 780, 1014, 1254], h = HUONG();
    return nhat_(f('M14 138H1266V262H14zM578 172V262H702V172z', '#f4f2ec').replace('/>', ' fill-rule="evenodd"/>') // lối thông là ô trống, nhìn ra vườn sau ở lớp xa
      + f('M578 172l24 16v66l-24 8z', '#d9d6cf') + f('M702 172l-24 16v66l24 8z', '#e6e3dc') + f('M578 172h124l-24 16h-76z', '#b98552') + f('M578 262l24-8h76l24 8z', '#d8d5ce') + p('M578 262v-90h124v90', 'none', 1.8)
      + R(14, 250, 564, 12, '#4b5056', 0) + R(702, 250, 564, 12, '#4b5056', 0) + l('M14 250h564M702 250h564', 1.200, '#2b2f33')
      + [[14, 53], [209, 283], [439, 578], [702, 775], [969, 1043], [1199, 1266]].filter(([a, b]) => b - a > 14).map(([a, b]) => lamGo(a + 4, b - 4, 156, 250)).join('') /* lam gỗ ở mảng tường giữa các phòng */
      + mo_(f('M14 138H1266V158H14z', BONG), .22) + (CO_NANG() && CANH.buoi !== 'trua' ? mo_(f(COTX.map((x) => `M${x + 6} 158h${26 * h}v104h${-26 * h}z`).join(''), BONG), .1) : '')
      + Object.keys(PHONG).map((id) => phong(id, m[id])).join('') + (BANG_SAN[CANH.dip] ? '' : DIEU5), DEM() ? .06 : .13) // ngày lễ: băng rôn treo ở chỗ này
      // sân xi măng, hiên gạch tàu, bậc tam cấp
      + lat(640, 110, 274, SAN, '#bfb097', '#d2c5af', '#b09f86', 21) + loiDi(274, 104) + mo_(f('M-60 274H1340V' + (CO_NANG() ? 290 : 284) + 'H-60z', BONG), .16) + he(14, 1266, 262, 9, 12, '#eceae4', '#c9c6bf') + l(N(42, (k) => `M${18 + k * 30} 253l${so((k * 30 - 622) * .018)} 9`), .7, '#d2cfc8') + he(566, 714, 282, 8, 8, '#e2dfd8', '#bdb9b1')
      + [[394, 258], [405, 259], [420, 258], [431, 259]].map(([x, y], k) => dep(x, y, ['#3a78a8', '#c8573c', '#4a8a5c', '#6b5a8c'][k])).join('')
      + COTX.map((x) => cot(x, 138, 122)).join('')
      // mái bằng, cổng giữa dạng khung chữ nhật trên lối thông
      + matMai(-6, 1286, 125) + maiBang(-6, 1286, 140) + R(562, 92, 156, 34, '#fbfaf6', 1.6) + R(562, 92, 14, 170, '#fbfaf6', 1.6) + R(704, 92, 14, 170, '#fbfaf6', 1.6) + R(566, 150, 6, 96, '#b98552', 0) + R(708, 150, 6, 96, '#b98552', 0)
      + R(514, 140, 252, 26, '#b3342a', 1.6) + VIENTRONG(517, 143, 246, 20, '#f2c14f', 1) + chu(577, 158, 14, 'TIÊN HỌC LỄ', '#ffe28a', 800) + chu(703, 158, 14, 'HẬU HỌC VĂN', '#ffe28a', 800) // cột cờ đứng giữa hai vế
      + (DEM() ? sang(Object.keys(PHONG).map((id) => { const x = PHONG[id].x; const v = (a, b, y) => `M${x + a} 274H${x + b}L${so(px(640 + (x + b - 640) * 1.95, y))} ${y}H${so(px(640 + (x + a - 640) * 1.95, y))}z`; return mo_(f(v(-96, -8, 352), '#ff9f3a'), .2) + mo_(f(v(-90, -14, 318), '#ffc864'), .34) + (m[id] ? mo_(f(`M${x + 12} 274h50l24 36H${x - 12}z`, '#ffd96b'), .14) : ''); }).join('')) : '') // đèn trong phòng hắt xuống sân
      + TRONG + PHONG_THAY + dipSan() + datMua(GOC.map((g) => g[0])) + bongCay(284, 296, 190, 51) + bongCay(1046, 296, 200, 61) + O_AN_QUAN(470, 404) + LO_CO(766, 372) + SAN_CAU(1014, 394) + SAN_RO(1188, 372) + GOC_DAY + GON(150, 360) + DUONG_CHAY
      + co(20, 278, 1.1) + co(492, 280, .8) + co(812, 280) + co(1258, 284, 1.2) + co(664, 352, .7) + co(90, 420, 1.300) + co(880, 426, 1.200)
      + BANGTIN + bong(640 + 10 * h, 309, 60, 6) + he(604, 676, 298, 6, 9, '#e6dfd2', '#b9ad99') + he(620, 660, 289, 5, 7, '#efe9de', '#c8bda9') + laco(640, 290, 206) + bangSan()
      // bồn gạch quanh gốc cây
      + GOC.map(([x, y]) => bong(x, y + 8, 46, 7) + p(`M${x - 40} ${y - 6}q0-9 40-9t40 9v9q0 9-40 9t-40-9z`, '#b98a6a', 1.4) + e(x, y - 6, 40, 8.500, '#d9b493', 1.200) + e(x, y - 6, 33, 6.500, '#6f5642', 0) + l(N(7, (k) => `M${x - 34 + k * 11} ${y - 1 + (k > 0 && k < 6 ? 2 : 0)}v7`), .9, '#946850')).join('')
      + bang(284, 292, .86, 101) + phuong(1046, 292, .84, 201);
  }

  // ══ CỔNG TRƯỜNG ══ đứng từ vỉa hè nhìn vào, cổng mở, thấy sân và dãy lớp bên trong
  const tru = (x) => R(x - 17, 120, 34, 148, '#fbfaf6', 1.6) + R(HUONG() > 0 ? x + 8 : x - 15, 122, 8, 144, '#dedad1', 0) + R(x - 8, 148, 16, 92, '#b98552', 1) + R(x - 22, 252, 44, 16, '#4b5056', 1.6); /* 12/2026: trụ cổng trắng, ốp gỗ, chân xám */
  /** Cánh cổng sắt mở vào trong: thu nhỏ dần theo chiều sâu. d = 1 cánh trái, -1 cánh phải. */
  const canh = (x, d) => `<g transform="translate(${x} 0) scale(${d} 1)">${mo_(f('M0 152L30 164V254L0 266z', '#4b5056'), .28)}${l('M0 152L30 164V254L0 266zM0 206l30 4M0 216l30 2', 2.600, '#3d4247')}${l('M6 155v109M12 157v105M18 159v101M24 162v95', 1.500, '#6b7177')}</g>`;
  const MAI_CONG = R(462, 88, 356, 14, '#3d4247', 1.4) + R(470, 102, 340, 5, '#b98552', 0); /* mái che cổng phẳng, mặt dưới ốp gỗ */
  const banhmi = G(372, 270, e(-34, -8, 13, 13, '#4b4640', 1.6) + e(34, -8, 13, 13, '#4b4640', 1.6) + e(-34, -8, 9, 9, '#cfc6b4', 0) + e(34, -8, 9, 9, '#cfc6b4', 0) + l('M-34-17v18M-43-8h18M-40-14l12 12M-40-2l12-12M34-17v18M25-8h18M28-14l12 12M28-2l12-12', .9, '#7d776b') + l('M54-44h18v30', 2.400, '#8d9499') + R(-54, -52, 108, 36, '#efece2', 1.5, 1.500) + R(-54, -21, 108, 6, '#c23a2e', 1)
    + R(-50, -94, 100, 42, '#e3eef0', 1.4) + R(-50, -66, 100, 2.500, '#b9c4c8', 0) + N(6, (k) => p(`M${-45 + k * 15}-67q-2-8 6.500-9t7.500 9z`, ['#cf8a3e', '#d99a52'][k % 2], 1) + l(`M${-41 + k * 15}-74l3 4`, .8, '#8f5524')) + R(-45, -62, 18, 9, '#d8573f', .8) + R(-25, -61, 14, 8, '#7fae5a', .8) + R(-9, -62, 18, 9, '#f0dcae', .8) + R(11, -61, 14, 8, '#e8913c', .8) + R(27, -63, 18, 10, '#b5764a', .8) + mo_(f('M-47-91h10l-14 30v-12z', '#ffffff'), .5) + R(-57, -110, 3, 60, '#8d9499', 1) + R(54, -110, 3, 60, '#8d9499', 1)
    + N(8, (k) => p(`M${-52 + k * 13}-118h13l${so((k - 3) * 2.300)} 14q-8 6-${so(15.300)} 0z`.replace('--', '-'), k % 2 ? '#f2e6cc' : '#3b8156', 1)) + chu(0, -29, 17, 'BÁNH MÌ', '#b3342a', 800));
  const cantin = G(1004, 264, R(-92, -138, 184, 138, '#f4f2ec', 1.6) + R(-76, -84, 152, 56, '#4a362c', 1.4) + N(2, (r) => R(-70, -61 + r * 25, 140, 3, '#a8754a', 0)) + N(6, (k) => R(-66 + k * 17, -77, 11, 16, ['#cf9a35', '#b5432f', '#4a8a5c', '#3a78a8'][k % 4], .8, 1.500)) + N(6, (k) => p(`M${-64 + k * 16}-37q-2-12 6-12t6 12z`, ['#e9c15c', '#e79a84', '#9cc9dc'][k % 3], .9)) + l('M44-84v12M56-84v10M67-84v13', .8, '#d8cbb0') + R(40, -72, 8, 12, '#d9503a', .7) + R(52, -74, 8, 13, '#e9c15c', .7) + R(63, -71, 8, 12, '#4a8a5c', .7)
    + R(-84, -30, 168, 8, '#c99a5f', 1.4) + R(-78, -22, 156, 22, '#a8754a', 1.4) + l('M-40-22v22M0-22v22M40-22v22', 1, '#805536') + R(-102, -100, 204, 9, '#3d4247', 1.5) + R(-96, -91, 192, 4, '#b98552', 0) + R(-70, -144, 140, 28, '#2f6b4c', 1.5, 1) + VIENTRONG(-67, -141, 134, 22, '#f4e3b0', 1) + chu(0, -123, 20, 'CĂN-TIN', '#f4e3b0', 800));
  /** Trạm xe buýt tham quan (12/2026, thay sạp áo: Tủ đồ đã vào Phòng thay đồ trong sân): mái xanh, vách kính, tranh danh lam, ghế chờ. */
  const XE_BUYT = G(176, 268, bong(0, 2, 66, 6) + R(-50, -98, 5, 98, '#5b6670', 1) + R(45, -98, 5, 98, '#5b6670', 1)
    + mo_(R(-46, -88, 92, 56, '#cfe6ee', 1), .85) + R(-42, -84, 38, 46, '#f7efd8', 1) + R(-42, -84, 38, 9, '#b3342a', 0) + chu(-23, -77.400, 6.400, 'THAM QUAN', '#fff6dc', 800)
    + R(-39, -73, 32, 24, '#9fd4e8', 0) + p('M-39-49l9-15 7 8 5-5 11 12z', '#3b8156', .8) + e(-14, -67, 3, 3, '#f2c14f', 0) + chu(-23, -41, 5.200, 'Chọn cảnh đấu', '#2c6490', 800)
    + R(2, -84, 38, 46, '#fdfdf6', 1) + chu(21, -76, 5.600, 'LỊCH CHẠY', '#2c6490', 800) + l(N(5, (k) => `M7 ${-70 + k * 6}h28`), 1, '#9aa3a8')
    + R(-36, -28, 72, 6, '#a8754a', 1.200) + l('M-30-22v22M30-22v22', 2.200, '#5b6670')
    + p('M-60-98h120l-6-12H-54z', '#2c6490', 1.400) + R(-60, -100, 120, 4, '#245478', 0)
    + R(59, -128, 3, 128, '#5b6670', .9) + R(40, -140, 42, 20, '#2c6490', 1.200, 2) + chu(61, -126.500, 8.500, 'XE BUÝT', '#fff6dc', 800));
  /** Phòng thay đồ trong sân: gian gỗ sơn xanh sát tường, mái ngói, rèm sọc kéo một bên, trong treo áo đỏ. Gốc (803, 274). */
  const PHONG_THAY = G(803, 274, bong(0, 2, 30, 4) + R(-24, -72, 48, 72, '#5d9cc6', 1.400) + l('M-12-72v20M12-72v20M-24-60h48', .8, '#4b86ad')
    + R(-21, -70, 42, 12, '#2c6490', 1, 1.500) + chu(0, -61.400, 6.600, 'THAY ĐỒ', '#fff6dc', 800)
    + R(-16, -54, 32, 54, '#2c3a46', 1.100) + l('M7-52v4', 1, '#8a8f94') + p('M2-48l-6 5 3 4 3-2v13h11v-13l3 2 3-4-6-5q-5 3-11 0z', '#d0342a', .8)
    + p('M-16-54h17q-3 14 0 27t-2 27h-15z', '#f2c14f', 1.100) + l('M-11-54q-2 27 0 54M-5-54q2 27-1 54', 1.400, '#e0a43a') + l('M-18-55h36', 1.800, '#6b5a44')
    + R(-30, -78, 60, 6, '#3d4247', 1.200) + R(-20, -2, 40, 4, '#c9b79a', 1), .85);
  /** Cột điện bê tông, dây chằng chịt, loa phường. */
  const COTDIEN = p('M860 272l3-262h8l3 262z', '#b3aca0', 1.3) + l('M862 60h10M862 110h10M861 160h12M861 210h12', 1, '#8f897e') + R(846, 34, 42, 4, '#8d8a82', 1) + R(850, 50, 34, 4, '#8d8a82', 1)
    + l('M-60 22Q400 74 848 34T1340 40M-60 34Q420 84 852 38T1340 52M-60 30Q300 96 852 50T1340 66M-60 52Q440 100 854 52T1340 60M862 52q-12 12-4 22t6 14', 1, '#4b4a48') + R(854, 84, 24, 18, '#7d8587', 1.2)
    + p('M852 66l-18-8v20l18-6z', '#9aa3a6', 1.2) + e(834, 68, 3.500, 10, '#6d7679', 1) + p('M882 66l18-8v20l-18-6z', '#9aa3a6', 1.2) + e(900, 68, 3.500, 10, '#6d7679', 1);
  const XE_DAP = (x, y) => G(x, y, bong(0, 2, 40, 4) + l('M-21-28v28M-34-14h26M-30-24l18 20M-30-4l18-20M21-28v28M8-14h26M12-24l18 20M12-4l18-20', .5, '#9aa3a6') + e(-21, -14, 13.500, 14, 'none', 1.8) + e(21, -14, 13.500, 14, 'none', 1.8) + l('M-21-14l12-20h22l8 20M-9-34l10 20 12-20M1-14h-22M13-34l-2-8h-8M-9-34l-2-6', 2.200, '#2f7f9c') + p('M-18-42q7-3 13 0l-5 3z', '#4a3a30', 1) + R(-34, -33, 20, 3, '#5d6a70', .8) + e(1, -14, 3.500, 3.500, '#5d6a70', .9) + R(12, -40, 15, 11, '#c9a05c', 1) + l('M12-36h15M17-40v11M22-40v11', .7, '#8a6a34'));
  const XE_MAY = (x, y) => G(x, y, bong(0, 2, 46, 5) + e(-28, -13, 12.500, 13, '#3a3835', 1.6) + e(-28, -13, 6.500, 7, '#b9c0c3', 1) + e(28, -13, 12.500, 13, '#3a3835', 1.6) + e(28, -13, 6.500, 7, '#b9c0c3', 1) + p('M-40-28q10-9 24-6l14 4 10 12H-2q-8 0-12-8-8 0-12 4z', '#a83a30', 1.5) + p('M6-18h12l6-26 6 2 4 18q-12-4-16 10H4z', '#e6e0d2', 1.5) + p('M-32-36q16-6 34-2l2 5q-18 2-36 1z', '#33302d', 1.3) + p('M18-52l12 2-1 8-9 2z', '#a83a30', 1.3) + e(29, -46, 3, 4, '#f4e9c0', 1) + l('M22-52l-8-4M24-52l3-8', 2) + e(28, -61, 3.500, 2.600, '#9aa3a6', 1) + l('M-36-12H-8', 2.600, '#b9c0c3') + R(-46, -40, 12, 3, '#8d9499', .9));
  /** Quán trà đá: bàn nhựa thấp, ấm, cốc, ghế đẩu nhựa. */
  const gheNhua = (x, y, c, c2) => p(`M${x - 7} ${y - 15}h14l3 15h-4l-2-8h-8l-2 8h-4z`, c, 1.200) + e(x, y - 15, 8, 2.800, c2, 1);
  const TRA_DA = (x, y) => bong(x, y + 2, 58, 7, .16) + gheNhua(x - 42, y - 4, '#2f6fa3', '#5a95c4') + gheNhua(x + 42, y + 2, '#c23a2e', '#dd6a56') + p(`M${x - 22} ${y - 22}h44l4 22h-4l-4-16h-36l-4 16h-4z`, '#3a78a8', 1.300) + f(`M${x - 24} ${y - 28}h48l3 7h-54z`, '#6aa5cf') + p(`M${x - 14} ${y - 25}q-2-12 7-13t8 13z`, '#b9c4c8', 1.100) + l(`M${x - 5} ${y - 33}l6-4M${x - 11} ${y - 40}q4-5 8 0`, 1.400) + N(3, (k) => R(x + 5 + k * 6, y - 33, 4.500, 8, '#d8b45c', .8));
  function cong() {
    return f('M-60 178H497V268H-60zM783 178H1340V268H783z', '#f4f2ec')
      + f('M-60 176H497V182H-60zM783 176H1340V182H783z', '#3d4247') + mo_(f('M-60 182H497V188H-60zM783 182H1340V188H783z', BONG), .12) + f('M-60 250H497V268H-60zM783 250H1340V268H783z', '#4b5056') + l('M-60 250H497M783 250H1340', 1.200, '#2b2f33')
      + [254, 1110, -40, 1300].map((x) => R(x, 166, 26, 102, '#fbfaf6', 1.4) + R(HUONG() > 0 ? x + 19 : x + 1, 168, 6, 98, '#dedad1', 0) + R(x - 2, 162, 30, 5, '#3d4247', 0)).join('')
      + l('M804 236a7 7 0 1 1 8 7M796 226l-4-6M818 228l5-5M798 246l-4 4M834 240v-11l11-9 11 9v11zM842 240v-8h6v8', 1.400, '#fbf4df') // nét phấn trẻ con vẽ lên tường
      // vỉa hè gạch chụm về cổng, đường vào cổng
      + lat(640, 156, 266, '#cfc0a8', '#c3b299', '#dacdb8', '#b3a289', 23, 350, 930)
      + f('M532 266h216l180 170H352z', '#98918a') + f('M532 266h216l10 9H522z', '#b3aba2') + mo_(f('M420 372l60-6 30 10-80 8zM742 318l44-4 20 8-50 6zM600 404l70-4 26 10-84 8z', '#6d6761'), .35) + l('M640 284v10M640 304v14M640 330v18M640 362v24M640 402v34', 2.600, '#d8d2c6')
      + p('M532 266L352 436h14L540 266zM748 266l180 170h-14L740 266z', '#e2d7c4', 1.2)
      + bongCay(16, 306, 150, 71) + mo_(f('M912 266h184l34 18H896z', BONG), .16)
      + canh(531, 1) + canh(749, -1) + tru(514) + tru(766) + MAI_CONG + R(492, 104, 296, 32, '#2c6490', 1.8, 1) + VIENTRONG(496, 108, 288, 24, '#ffe28a', 1.200) + chu(640, 128, 22, 'TRƯỜNG TIỂU HỌC', '#fff6dc', 800)
      + COTDIEN + XE_BUYT + bong(372, 273, 70, 7) + banhmi + cantin
      + (DEM() ? sang(mo_(R(928, 180, 152, 56, '#ffd96b', 0), .34) + mo_(f('M928 270h152l40 40H892z', '#ffd96b'), .16) + mo_(R(322, 176, 100, 42, '#ffd96b', 0), .4) + mo_(f('M318 274h108l24 30H296z', '#ffd96b'), .14)) : '') // đèn căn-tin, đèn xe bánh mì
      + XE_DAP(456, 276) + XE_MAY(1222, 304) + datMua([40, 300, 1000]) + co(236, 284) + co(902, 282, 1.1) + co(1252, 420, 1.400) + co(330, 426, 1.100)
      + bang(16, 306, 1.020, 301) + TRA_DA(96, 392) + dipCong();
  }

  /** Buổi tối: dây đèn lồng giấy căng giữa hai cây (hoặc hai bên cổng), chừa khoảng lá cờ, không đèn nào che cờ; vệt đèn trên gạch là mảng phẳng. Cùng cảnh với bản 3D (s3-canh.js). */
  function denLong(id) {
    if (!DEM()) return '';
    const s = id === 'san', day = s ? [[-40, 84, 284, 76, 22, 7], [284, 76, 571, 93, 14, 6], [712, 93, 1046, 74, 14, 7], [1046, 74, 1320, 88, 20, 5]] : [[-40, 80, 462, 95, 6, 9], [861, 82, 1320, 84, 7, 8]], M = ['#ffd27a', '#ffb45e', '#ffe0a0', '#f0784a'];
    return sang('<g class="sn-denlong">' + day.map(([a, b, c, d, v, n]) => l(`M${a} ${b}Q${(a + c) / 2} ${(b + d) / 2 + v * 2} ${c} ${d}`, 1.3, '#1d2238') + N(n, (i) => { const t = (i + .5) / n, x = so(a + (c - a) * t), y = so(b + (d - b) * t + v * 4 * t * (1 - t) + 11), k = i % 3 === 1 ? 1.18 : 1, m = M[i % 4]; return G(x, y, R(-3.5, -10.5, 7, 3, '#7a3322', 0) + e(0, 0, 8.5, 9.2, m, 0) + mo_(e(0, 0, 4.6, 8.8, '#fff6d8', 0), .6) + l('M-7.9-3.400h15.800M-7.9 3.400h15.800', .7, '#b8642c') + R(-3.5, 7.8, 7, 2.6, '#7a3322', 0) + l('M0 10v6', 1.4, '#c8452c'), k); })).join('') + '</g>'
      + (s ? [212, 420, 875, 1120] : []).map((x) => mo_(e(x, 300, 118, 17, '#ffb257', 0), .2) + mo_(e(x, 298, 66, 9, '#ffd27a', 0), .2)).join(''));
  }

  /** Cành lá sát mắt ở hai góc trên, trôi nhanh hơn cảnh: như đang đứng dưới bóng cây. */
  function can(id) {
    const c = mauLa(id === 'san' ? 'bang' : 'phuong'), to = id === 'san', d = to ? 25 : 12, r = to ? 9 : 3.200;
    const goc = (x, h, k) => l(`M${x} -6q${k * 44} 14 ${k * 96} 12M${x + k * 30} 2q${k * 22} 16 ${k * 34} 26`, 3.400, '#54402f') + f(rai(x + k * 20, 2, 62, 19, to ? 34 : 110, d, r, h) + rai(x + k * 78, 4, 46, 11, to ? 16 : 60, d, r, h + 2) + rai(x + k * 52, 18, 22, 9, to ? 9 : 34, d, r, h + 4), tron(c[0], '#1f2a1c', .34)) + f(rai(x + k * 30, -2, 56, 11, to ? 15 : 60, d * .9, r * .9, h + 6), c[0]);
    return goc(70, 5, 1) + goc(1210, 8, -1);
  }
  /** Tiền cảnh sát mắt (12/2026): bụi lá sẫm ở mép dưới khung, trôi nhanh nhất. Thấp, chừa khoảng giữa để không che người và chỗ bấm. */
  function truoc() {
    const c = mauLa('phuong'), buiLa = (x, r, cao, h) => { const q = ngau(h), la = (n, d, w) => f(N(n, () => { const u = (q() - .5) * 2; return motLa(x + u * r, 442, -Math.PI / 2 + u * .75 + (q() - .5) * .5, (cao * (1 - u * u * .55)) * (.7 + q() * .45), w); }), '#000000'); return la(26, 0, 9).replace('#000000', tron(c[0], '#141f1c', .62)) + la(15, 0, 6.5).replace('#000000', tron(c[0], '#141f1c', .4)); }, bui1 = (x, r, cao, h) => `<g class="sn-khomla" data-x="${x}" data-r="${r}" data-c="${cao}">${buiLa(x, r, cao, h)}</g>`; /* từng bụi một nhóm: em đứng sau thì bụi đó mờ đi (arena-san.js) */
    return bui1(120, 92, 62, 5) + bui1(262, 48, 34, 9) + bui1(1168, 96, 64, 12) + bui1(1030, 46, 32, 15);
  }

  // ── XÂY TRƯỜNG: 5 công trình em góp xu xây dần trên sân. Mỗi món vẽ quanh gốc (0, 0) = điểm chạm đất. ──
  const den1 = (x, toi) => G(x, 0, (toi ? sang(mo_(e(8, 4, 52, 10, '#ffd96b', 0), .28)) : '') + bong(0, 2, 10, 3) + R(-5, -8, 10, 8, '#4b555e', 1.3) + R(-2, -104, 4, 98, '#5b6670', 1.1) + l('M0-100q0-8 10-10', 2, '#5b6670') + p('M2-118h16l-3 10H5z', '#33424f', 1.300) + (toi ? sang(R(5, -108, 10, 8, '#ffd96b', 0)) : R(5, -108, 10, 8, '#f4ead2', 1)));
  const XAY = {
    // bồn gạch xây bọc quanh gốc bàng, trồng mười giờ và cúc
    hoa: { ten: 'Bồn hoa', gia: 20, x: 284, y: 309, cho: [284, 322],
      ve: () => bong(0, 4, 62, 6) + p('M-56-14q0-8 56-8t56 8v10q0 8-56 8t-56-8z', '#b5654a', 1.500) + e(0, -14, 53, 6.500, '#6b4a3c', 1) + l('M-50-5q50 10 100 0M-38-6v8M-22-4v9M-6-3v9M10-3v9M26-4v9M42-7v9', 1, '#8d4230') + p('M-5-14l1-34h9l1 34z', '#7d6250', 1.200) + f(rai(0, -19, 50, 7, 70, 9, 2, 4), '#4f8a3f')
        + N(22, (k) => e(so(-46 + k * 4.400), so(-20 - (k * 7) % 9 + Math.abs(k - 10.500) * .25), 2.800, 2.600, ['#e0708a', '#f2c14f', '#fdfdf6', '#d8483a'][k % 4], .7)) },
    chau: { ten: 'Chậu cây hành lang', gia: 40, x: 640, y: 262, cho: [330, 312],
      ve: () => [-588, -394, -364, -164, 168, 198, 364, 396].map((x) => G(x, 0, p('M-9-14h18l-3 14H-6z', '#a9513a', 1.4) + R(-10, -16, 20, 4, '#c0684c', 1.1) + f([-2.500, -2.050, -1.700, -1.300, -.95, -.6].map((a, k) => motLa(0, -15, a, 22 + (k * 7) % 8, 4.500)).join(''), '#4f8a3f') + f([-2.200, -1.500, -.8].map((a) => motLa(0, -15, a, 20, 2.600)).join(''), '#83b45c'))).join('') },
    ghe: { ten: 'Ghế đá', gia: 60, x: 1136, y: 318, cho: [1136, 336],
      ve: () => bong(0, 2, 46, 6) + R(-30, -16, 9, 16, '#9f998c', 1.4) + R(21, -16, 9, 16, '#9f998c', 1.4) + f('M-40-24h80l4 5h-88z', '#d8d2c6') + R(-44, -19, 88, 7, '#bdb6a8', 1.5) + f('M-30-22h4v1.500h-4zM-12-23h5v1.500h-5zM8-21.500h4v1.500h-4zM26-23h5v1.500h-5z', '#a8574a') + l('M-34-15h68', .9, '#9f998c') },
    cay: { ten: 'Cây bàng non', gia: 90, x: 800, y: 300, cho: [800, 318],
      ve: () => { const [c0, c1, c2] = mauLa('bang'); return bong(0, 3, 34, 6) + e(0, -3, 24, 7, '#b98a6a', 1.400) + e(0, -5, 19, 5, '#6b4a3c', 0) + p('M-2.500-5q2-40 0-76h5q-1 40 1 76z', '#7d6250', 1.200) + l('M10-4V-46M-10-4V-46M-10-40h20', 2, '#c9a05c')
        + [[0, -58, 34, 7, 34], [2, -74, 27, 6, 28], [0, -90, 17, 6, 20]].map(([a, b, rx, ry, n], k) => f(rai(a, b + 2, rx, ry, n, 11, 4, 60 + k), c0) + f(rai(a, b - 1, rx * .9, ry * .8, n, 10, 3.600, 70 + k), c1) + f(rai(a, b - 4, rx * .7, ry * .5, n >> 1, 9, 3, 80 + k), c2)).join(''); } },
    den: { ten: 'Đèn sân', gia: 120, x: 640, y: 300, cho: [492, 330], ve: (toi) => den1(-152, toi) + den1(262, toi) },
  };
  const XAY_THU_TU = ['hoa', 'chau', 'ghe', 'cay', 'den'];

  const veCanh = (fn) => (id, mo, c) => {
    const cu = CANH;
    CANH = Object.assign({}, CANH0, c || {});
    try { return fn(id, mo); } finally { CANH = cu; }
  };
  /** Ruột <svg viewBox="0 0 1280 430"> của một công trình; moi = vừa xây (lớp sn-moc để mọc lên một lần). */
  const veXay = veCanh((id, moi) => {
    const m = XAY[id];
    return m ? G(m.x, m.y, `<g class="sn-moc${moi ? ' is-moi' : ''}">${gon(vien(anhSang(m.ve(DEM()), .5), '#6a4f3a', .8))}</g>`) : '';
  });
  const xay = (id, c, moi) => veXay(id, moi, c);

  /** Lớp hạt HTML (mưa, lá, cánh hoa): ít phần tử, chỉ transform + opacity, chạy vài chục giây rồi dừng (css/arena-san.css § .sn-hat). */
  function hat(c) {
    const k = !c ? '' : c.troi === 'mua' ? 'mua' : c.troi === 'phun' ? 'phun' : c.troi === 'gio' || c.mua === 'thu' ? 'la' : c.mua === 'xuan' ? 'hoa' : c.mua === 'he' ? 'phuong' : c.mua === 'dong' ? 'kho' : '';
    if (!k) return '';
    const n = { mua: 26, phun: 22, la: 9, hoa: 9, phuong: 7, kho: 6 }[k];
    return `<div class="sn-hat is-${k}" aria-hidden="true">${N(n, (i) => `<i style="--x:${((i * 37) % 100).toFixed(0)}%;--d:${((i * 0.37) % 3).toFixed(2)}s;--t:${(k === 'mua' ? .8 + (i % 4) * .08 : k === 'phun' ? 2.2 + (i % 3) * .3 : 6 + (i % 4) * .9).toFixed(2)}s"></i>`)}</div>`;
  }
  const XA = { san: xaSan, cong: xaCong }, NEN = { san, cong };
  const veLop = veCanh((id, mo) => {
    const k = NEN[id] ? id : 'san';
    return { xa: gon(anhSang(vien(XA[k](), '#8a7660', .5), .42)), nen: gon(anhSang(vien(NEN[k](mo), '#6a4f3a', .8), .5)) + gon(denLong(k)), can: gon(anhSang(can(k), .5)), truoc: k === 'san' ? gon(anhSang(truoc(), .45)) : '' };
  });
  // Nhớ 2 bộ lớp vẽ gần nhất (sân và cổng): vào lại sân, xây công trình, đổi nhiệm vụ thì khỏi vẽ lại hàng nghìn chiếc lá
  const nho = [];
  function lop(id, mo, c) {
    const khoa = JSON.stringify([id, Object.keys(mo || {}).filter((k) => mo[k]).sort(), c && [c.mua, c.buoi, c.troi, c.dip]]), cu = nho.find((x) => x[0] === khoa);
    if (cu) return cu[1];
    const v = veLop(id, mo, c);
    nho.unshift([khoa, v]); nho.length = Math.min(nho.length, 2);
    return v;
  }
  // Không truyền canh → mùa hè, buổi sáng, trời nắng
  const bg = (id, mo, c) => { const v = lop(id, mo, c); return v.xa + v.nen; };
  /** Người trong cảnh cũng ngả theo ánh sáng của buổi (đêm thì nhẹ hơn cảnh, để còn nhìn rõ mặt). */
  const nguoi = veCanh((v) => anhSang(v, .17)), toDat = veCanh((v) => anhSang(v, .5));
  /** Màu mặt sân theo buổi: màn chiếu nối tiếp mặt sân xuống dưới tranh, không lộ đường ghép. */
  const matDat = (c) => toDat(`fill="${SAN}"`, null, c).slice(6, 13);
  global.EduArenaSanArt = { bg, lop, matDat, nguoi: (v, c) => nguoi(v, null, c), hat, PHONG, XAY, XAY_THU_TU, xay };
})(typeof window !== 'undefined' ? window : globalThis);
