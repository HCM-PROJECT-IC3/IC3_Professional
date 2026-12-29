/* js/tu-hoc/toan-hinh.js — hình vẽ của trang Tự học Toán: chấm tròn, hình phẳng, đồng hồ, góc và hình của 9 lớp.
   Hàm thuần, trả về chuỗi SVG (dùng ở toan-bai.js, toan-thu.js, mon-toan.js). */
(function (global) {
  'use strict';
  const N = '#14263B', B = '#0B5CAD', S = '#9FD0F5', Y = '#FFD24A', C = '#D9622B', G = '#2F8F5B';
  const V = `stroke="${N}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
  const svg = (w, h, s, nhan) => `<svg viewBox="0 0 ${w} ${h}" ${nhan ? `role="img" aria-label="${nhan}"` : 'aria-hidden="true"'}>${s}</svg>`;
  const cuc = (x, y, r, g) => [x + r * Math.cos(g * Math.PI / 180), y - r * Math.sin(g * Math.PI / 180)].map((v) => +v.toFixed(1));
  const chu = (x, y, t, co = 18) => `<text x="${x}" y="${y}" font-size="${co}" text-anchor="middle" dominant-baseline="central">${t}</text>`;

  const cham = (n) => svg(300, 124, Array.from({ length: n }, (_, i) => `<circle cx="${38 + (i % 5) * 56}" cy="${n > 5 ? (i > 4 ? 92 : 34) : 62}" r="21" fill="${B}"/>`).join(''), 'Các chấm tròn để đếm');
  function dang(k, i) {
    const m = [Y, S, C, G][i], H = { tron: `<circle cx="100" cy="70" r="54" fill="${m}" ${V}/>`, vuong: `<rect x="48" y="18" width="104" height="104" fill="${m}" ${V}/>`, tamgiac: `<path d="M100 14L166 124H34z" fill="${m}" ${V}/>`, chunhat: `<rect x="18" y="32" width="164" height="76" fill="${m}" ${V}/>` };
    return svg(200, 140, H[k], 'Hình cần gọi tên');
  }
  function matDongHo(x, y, r, g, p) {
    const so = Array.from({ length: 12 }, (_, i) => { const [a, b] = cuc(x, y, r * 0.78, 60 - i * 30); return chu(a, b, i + 1, r * 0.22); }).join('');
    const [gx, gy] = cuc(x, y, r * 0.44, 90 - (g % 12) * 30 - p / 2), [px, py] = cuc(x, y, r * 0.64, 90 - p * 6);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${V}/>${so}<path d="M${x} ${y}L${px} ${py}" stroke="${B}" stroke-width="5" stroke-linecap="round"/><path d="M${x} ${y}L${gx} ${gy}" stroke="${C}" stroke-width="9" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="6" fill="${N}"/>`;
  }
  const dongHo = (g, p) => svg(200, 200, matDongHo(100, 100, 92, g, p), 'Mặt đồng hồ. Kim ngắn màu cam, kim dài màu xanh');
  function goc(g) {
    const [x, y] = cuc(150, 130, 116, g), [a, b] = cuc(150, 130, 36, g);
    const cung = g === 90 ? `<path d="M176 130v-26h-26" fill="none" ${V}/>` : `<path d="M186 130A36 36 0 0 0 ${a} ${b}" fill="none" stroke="${C}" stroke-width="6"/>`;
    return svg(300, 150, `${cung}<path d="M266 130H150L${x} ${y}" fill="none" ${V}/><circle cx="150" cy="130" r="7" fill="${N}"/>`, `Góc ${g} độ`);
  }

  const khung = (s) => svg(360, 200, s);
  const LOP = {
    1: khung([[70, B], [130, B], [190, B]].map(([x, m]) => `<circle cx="${x}" cy="66" r="25" fill="${m}" ${V}/>`).join('') + [[250, Y], [310, Y]].map(([x, m]) => `<circle cx="${x}" cy="66" r="25" fill="${m}" ${V}/>`).join('') + `<path d="M42 108v14h176v-14M222 108v14h116v-14" fill="none" ${V}/>${chu(130, 158, '3', 46)}${chu(204, 158, '+', 46)}${chu(280, 158, '2', 46)}`),
    2: khung(matDongHo(180, 100, 88, 8, 30)),
    3: khung(Array.from({ length: 24 }, (_, i) => `<rect x="${72 + (i % 6) * 36}" y="${28 + Math.floor(i / 6) * 36}" width="36" height="36" fill="${i % 6 < 4 ? S : Y}" stroke="${N}" stroke-width="4"/>`).join('')),
    4: khung(`<circle cx="180" cy="100" r="82" fill="${Y}" ${V}/><path d="M180 100V18A82 82 0 0 1 262 100z" fill="${C}" ${V}/><path d="M98 100h164M180 18v164" ${V}/>`),
    5: khung(`<path d="M90 80L150 46H290L230 80z" fill="${S}" ${V}/><path d="M90 80H230V174H90z" fill="${B}" ${V}/><path d="M230 80L290 46V140L230 174z" fill="${Y}" ${V}/><path d="M90 127H230L290 93M137 80v94M184 80v94M260 63v94" fill="none" ${V}/>`),
    6: khung(`<path d="M24 118H336M320 104l16 14-16 14" fill="none" ${V}/>${[-3, -2, -1, 0, 1, 2, 3].map((v, i) => `<path d="M${54 + i * 42} 106v24" ${V}/>${chu(54 + i * 42, 156, v < 0 ? '−' + -v : v, 24)}`).join('')}<path d="M96 98C120 34 198 34 222 94" fill="none" stroke="${C}" stroke-width="7"/><circle cx="222" cy="100" r="9" fill="${C}"/>`),
    7: khung(`<path d="M60 172L300 172L130 28z" fill="${S}" ${V}/><path d="M60 172L76 139A37 37 0 0 1 97 172z" fill="${C}" ${V}/><path d="M300 172L262 172A38 38 0 0 1 271 147z" fill="${Y}" ${V}/><path d="M130 28L114 61A37 37 0 0 0 158 52z" fill="${G}" ${V}/>`),
    8: khung(`<rect x="104" y="16" width="102" height="102" fill="${S}" ${V}/><rect x="206" y="16" width="62" height="102" fill="${Y}" ${V}/><rect x="104" y="118" width="102" height="62" fill="${Y}" ${V}/><rect x="206" y="118" width="62" height="62" fill="${C}" ${V}/>${chu(155, 68, 'a²', 34)}${chu(237, 68, 'ab', 28)}${chu(155, 150, 'ab', 28)}${chu(237, 150, 'b²', 28)}`),
    9: khung(`<path d="M50 172H316M180 188V14" ${V}/><path d="M98 22Q180 322 262 22" fill="none" stroke="${B}" stroke-width="9" stroke-linecap="round"/><circle cx="117" cy="80" r="10" fill="${C}" ${V}/><circle cx="243" cy="80" r="10" fill="${C}" ${V}/><path d="M117 80H243" stroke="${C}" stroke-width="5" stroke-dasharray="10 8"/>`),
  };

  const API = { cham, dang, dongHo, matDongHo, goc, cuc, chu, svg, LOP, MAU: { N, B, S, Y, C, G }, V };
  global.TuHocToanHinh = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
