/* ============================================================
   js/arena/arena-viet-parts.js — hình Việt Nam tự vẽ cho Đấu trường (SVG, mảng phẳng, cùng nét viền với np-art.js).
   Mỗi hình trong P là 1 hàm trả chuỗi SVG, gốc toạ độ (0,0) ở GIỮA CHÂN hình, vẽ lên trên. at(hình, x, y, cỡ, lật) đặt vào cảnh.
     Làng:     dinh · cong · nhatranh · rom · tre · cau · duacay · da (cây đa) · trau · non · sen
     Di tích:  denhung · khuevan · cotco · ngomon · chuacau · phoco(n) · dinhdoclap · haidang (kèm cột mốc)
     Lịch sử:  buom · coc (cọc Bạch Đằng) · voi · ngua (ngựa sắt) · xetho · hamdb · trongdong · chimlac
     Lễ hội:   co (Tổ quốc) · cohoi (ngũ sắc) · denlong · ongsao · lan · rong · trongho · ghengo · cayneu · banhchung · canh/caydao
   Cờ Tổ quốc: nền đỏ, tỉ lệ 2:3, sao vàng 5 cánh; không vẽ chân dung nhân vật lịch sử.
   Không <defs>, không gradient, không id → chèn bao nhiêu bản trong trang cũng không đụng nhau. Class vn-*: cử động ở css/arena-viet.css.
   ============================================================ */
(function (global) {
  'use strict';

  const INK = '#3a2a1e';
  const o = (w) => `stroke="${INK}" stroke-width="${w || 1.6}" stroke-linejoin="round" stroke-linecap="round"`;
  const rep = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join('');
  const at = (art, x, y, s, flip) => `<g transform="translate(${x} ${y})${(s && s !== 1) || flip ? ` scale(${flip ? -(s || 1) : s} ${s || 1})` : ''}">${art}</g>`;
  const R1 = (v) => Math.round(v * 10) / 10;
  const star = (cx, cy, r, n, inner) => {
    const pts = [];
    for (let k = 0; k < n * 2; k++) { const a = (Math.PI * k) / n - Math.PI / 2, q = k % 2 ? r * inner : r; pts.push(R1(cx + Math.cos(a) * q) + ' ' + R1(cy + Math.sin(a) * q)); }
    return 'M' + pts.join('L') + 'z';
  };
  const P = {};

  // ── Làng quê ──
  /** Mái cong, 2 đầu đao vút lên. w: nửa bề rộng, h: cao mái. Gốc ở giữa mép dưới mái. */
  const roof = (w, h, c, c2) => {
    const n = Math.round(w / 13);
    return `<path d="M${-w - 14} ${-h * .42}Q${-w * .88} -2 ${-w * .62} 0H${w * .62}Q${w * .88} -2 ${w + 14} ${-h * .42}Q${w * .8} ${-h * .3} ${w * .56} ${-h}H${-w * .56}Q${-w * .8} ${-h * .3} ${-w - 14} ${-h * .42}z" fill="${c}" ${o(2)}/>
    <path d="${rep(n, (k) => { const t = ((k + .5) / n) * 2 - 1; return `M${R1(t * w * .52)} ${-h + 3}L${R1(t * w * .62)} -4`; })}" stroke="${c2}" stroke-width="1.6"/>
    <path d="M${-w * .6} ${-h}h${w * 1.2}" stroke="${c2}" stroke-width="5" stroke-linecap="round"/>
    <path d="M${-w * .56} ${-h}q-10-4-8-14 8 2 12 12M${w * .56} ${-h}q10-4 8-14-8 2-12 12" fill="${c}" ${o(1.6)}/>`;
  };
  const NGOI = ['#b4552f', '#8c3d22'], NGOI2 = ['#a84c2c', '#84371f'], VANG = ['#d8992c', '#ad7318'], NAU = ['#7b6a5c', '#564a40'];
  const cols = (xs, y0, y1, c, w) => xs.map((x) => `<rect x="${x - (w || 4)}" y="${y0}" width="${(w || 4) * 2}" height="${y1 - y0}" fill="${c}" ${o(1.4)}/>`).join('');

  P.dinh = () => `<g><path d="M-178 0v-9h356V0zM-166-9v-8h332v8z" fill="#cbbfa9" ${o()}/>
    <rect x="-138" y="-72" width="276" height="55" fill="#6b3522" ${o()}/>${rep(5, (k) => `<g fill="#8a4a2c" ${o(1.1)}><rect x="${-124 + k * 52}" y="-66" width="19" height="49"/><rect x="${-105 + k * 52}" y="-66" width="19" height="49"/></g><path d="M${-115 + k * 52}-58v34M${-96 + k * 52}-58v34" stroke="#e0b060" stroke-width="1.6" stroke-dasharray="5 4"/>`)}
    ${cols([-136, -84, -32, 32, 84, 136], -76, -17, '#a83a28', 4.5)}
    <g transform="translate(0 -72)">${roof(176, 76, ...NGOI)}<path d="M-13-80a13 13 0 0 1 26 0z" fill="#f2b632" ${o(1.4)}/></g>
    <rect x="-34" y="-84" width="68" height="17" rx="2" fill="#a12b22" ${o(1.4)}/><path d="M-24-75h48" stroke="#f2c94c" stroke-width="4" stroke-dasharray="8 5"/></g>`;
  P.cong = () => `<g><g fill="#e9d3a2" ${o(1.8)}><path d="M-80 0v-70l-12-8V0zM80 0v-70l12-8V0z"/><path d="M-78 0v-112H78V0H36v-46q-36-36-72 0V0z"/></g>
    <path d="M-54-97h108" stroke="#a83a28" stroke-width="10" stroke-dasharray="14 7"/><path d="M-36-50q36-34 72 0" stroke="#a83a28" stroke-width="3" fill="none"/>
    <g transform="translate(0 -112)">${roof(84, 34, ...NGOI2)}</g>
    <path d="M-70-20q12-12 22-2M52-30q12-10 20 0" stroke="#7a9a4a" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
  P.nhatranh = () => `<g><rect x="-62" y="-46" width="124" height="46" fill="#d9b47a" ${o()}/><path d="M-62-30h124M-62-15h124" stroke="#b98f55" stroke-width="1.4"/><rect x="-14" y="-38" width="28" height="38" fill="#5b3a22" ${o(1.4)}/><rect x="28" y="-36" width="22" height="18" fill="#5b3a22" ${o(1.4)}/><path d="M35-36v18M43-36v18" stroke="#d9b47a" stroke-width="1.6"/>
    <path d="M-82-38L-48-88H48L82-38q-10 6-20 1-10 7-20 1-10 7-22 1-10 7-20 0-10 7-22-1-10 6-20-1-10 6-20-1z" fill="#c79a4b" ${o(1.8)}/><path d="M-58-50l14-30M-32-46l8-36M-4-46v-38M24-46l-6-36M54-50L38-80" stroke="#a37832" stroke-width="1.8" fill="none"/></g>`;
  P.rom = () => `<g><path d="M-40 0q-8-54 40-82Q48-54 40 0z" fill="#e2b552" ${o(1.8)}/><path d="M0-96v20" ${o(4)}/><path d="M-26-4q-2-36 22-62M-6-4q0-30 6-62M24-4q0-34-20-62" stroke="#bd8f33" stroke-width="2" fill="none"/></g>`;
  P.tre = () => `<g class="vn-sway">${[[-26, -168, -54], [-10, -206, -20], [6, -214, 22], [22, -180, 62], [36, -138, 78]].map(([x, h, b], k) => {
    const d = `M${x} 0Q${R1(x + b * .1)} ${R1(h * .6)} ${x + b} ${h}`;
    return `<path d="${d}" stroke="${k % 2 ? '#5f9a3a' : '#79b04a'}" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#3f7a2a" stroke-width="7" fill="none" stroke-dasharray="1.6 22"/>${[[.45, 1], [.62, -1], [.78, 1], [.9, -1], [1, 1]].map(([t, q]) => {
      const X = R1(x + b * (t * t * .9 + t * .1)), Y = R1(h * t);
      return `<path transform="translate(${X} ${Y})${q < 0 ? ' scale(-1 1)' : ''}" d="M0 0q14-13 31-5-17 11-31 5zM0 0q7 10 25 13-14 5-25-13zM0 0q-10-10-23-3 11 8 23 3z" fill="${t > .7 ? '#58a03c' : '#458a30'}"/>`;
    }).join('')}`;
  }).join('')}</g>`;
  P.cau = () => `<g><path d="M-3.5 0q3-70 0-132h7q2 60 0 132z" fill="#b9a487" ${o(1.4)}/><path d="M-3-24h7M-2-48h6M-2-72h6M-2-96h6" stroke="#8d7a5e" stroke-width="1.6"/><g class="vn-sway" fill="#4f9a3a" ${o(1.2)}>${[-58, -20, 18, 54].map((a) => `<path d="M0-130q28-34 62-20-30 2-62 20z" transform="rotate(${a} 0 -130)"/><path d="M0-130q-28-34-62-20 30 2 62 20z" transform="rotate(${-a} 0 -130)"/>`).join('')}</g><g fill="#e0862c">${[[-5, -122], [4, -120], [-1, -115], [8, -125]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6"/>`).join('')}</g></g>`;
  P.duacay = () => `<g><path d="M-5 0q16-60 2-118h8q16 60 2 118z" fill="#a88558" ${o(1.6)}/><path d="M6-30q4 2 6 0M9-56q4 2 6 0M7-84q4 2 6 0" stroke="#7d5f39" stroke-width="2" fill="none"/><g class="vn-sway" fill="#4f9a3a" ${o(1.3)}>${[0, 34, 68, -30].map((a) => `<path d="M2-118q34-30 70 4-38-12-70-4z" transform="rotate(${a} 2 -118)"/><path d="M2-118q-34-30-70 4 38-12 70-4z" transform="rotate(${-a} 2 -118)"/>`).join('')}</g><circle cx="-4" cy="-112" r="6" fill="#8a6a3a" ${o(1.2)}/><circle cx="9" cy="-110" r="6" fill="#8a6a3a" ${o(1.2)}/></g>`;
  /** Dừa trên doi cát, cho cảnh có nước. */
  P.duacat = () => `<g><path d="M-58 8q16-16 60-16t58 16z" fill="#e8cf95" ${o(1.6)}/>${P.duacay()}</g>`;
  P.da = () => `<g><path d="M-34 0q16-40 8-92l52-2q-8 54 12 94z" fill="#7d5634" ${o(2)}/><path d="M-12-6q6-40 2-80M8-6q-2-40 2-80" stroke="#5d3d22" stroke-width="2.4" fill="none"/><path d="${rep(8, (k) => `M${-66 + k * 19}-96q3 34-1 ${52 + (k % 3) * 14}`)}" stroke="#6b4a2a" stroke-width="2.2" fill="none"/>
    <path d="M-108-96q-34-12-18-44-10-34 28-40 12-38 56-28 32-28 66-4 46-8 52 30 38 14 18 48 14 34-28 38-86 16-174 0z" fill="#3f8136" ${o(2)}/><path d="M-96-120q-10-24 20-30M-44-176q24-18 44-4M44-160q34-4 36 22M-30-120q20 14 44 0" stroke="#68ab4e" stroke-width="7" fill="none" stroke-linecap="round"/></g>`;
  P.trau = () => `<g><path d="M-40-26l-3 26h11l3-26zM24-26l-1 26h11l4-26z" fill="#4a4a55" ${o(1.8)}/><path d="M-24-26l-1 26h11l2-26zM8-26l1 26h11l1-26z" fill="#5f5f6c" ${o(1.8)}/><g transform="translate(0 -10)"><path class="vn-tail" d="M-54-42q-14 10-9 26" stroke="#4a4a55" stroke-width="3.4" fill="none" stroke-linecap="round"/><g fill="#5f5f6c" ${o(1.8)}><path d="M-54-44q6-18 34-18h34q26 0 30 20 2 20-12 28h-70q-18-6-16-30z"/><path d="M38-52q20-12 36 0 10 12-2 24-14 8-24-2z"/></g><path d="M44-54q-16-16-6-30 4 16 18 26zM62-58q16-12 13-28 12 16-2 32z" fill="#d8d0c0" ${o(1.6)}/><circle cx="61" cy="-42" r="2.4" fill="#1d1713"/><path d="M66-30h8" ${o(1.6)}/></g></g>`;
  P.non = () => `<g><path d="M-25 2Q-12-7 0-23 12-7 25 2 0 10-25 2z" fill="#f3e3b4" ${o(1.6)}/><path d="M-16-4q16 6 32 0M-9-11q9 4 18 0" stroke="#cfb676" stroke-width="1.2" fill="none"/></g>`;
  P.sen = (c) => `<g><ellipse cx="-24" cy="4" rx="27" ry="8" fill="#5fae52" ${o(1.3)}/><path d="M-24 4l-20-4M-24 4l18-5" stroke="#3f8a3a" stroke-width="1.4"/><path d="M8 2v-16" stroke="#458a30" stroke-width="3.4"/><path d="M8-12q-22 0-24-18 16 0 24 18zM8-12q22 0 24-18-16 0-24 18zM8-12q-16-12-8-28 10 10 8 28zM8-12q16-12 8-28-10 10-8 28z" fill="${c || '#f48fb1'}" ${o(1.3)}/><path d="M8-12q-9-18 0-32 9 14 0 32z" fill="#fbd0df" ${o(1.3)}/></g>`;

  // ── Cờ, đèn, hoa ──
  P.co = (h, w) => {
    const f = (w * 2) / 3;
    return `<g><path d="M0 0v${-h}" stroke="#8a8f98" stroke-width="${R1(Math.max(2.2, w / 20))}" stroke-linecap="round"/><g transform="translate(0 ${-h})"><g class="vn-wave"><path d="M0 0q${R1(w * .25)} ${R1(-f * .1)} ${R1(w * .5)} 0t${R1(w * .5)} 0v${R1(f)}q${R1(-w * .25)} ${R1(f * .1)} ${R1(-w * .5)} 0t${R1(-w * .5)} 0z" fill="#da251d" ${o(1.2)}/><path d="${star(w / 2, f / 2, w * .2, 5, .382)}" fill="#ffde00"/></g></g></g>`;
  };
  /** Cờ hội ngũ sắc, viền tua. */
  P.cohoi = (h, s) => {
    const q = s || 46, n = q / 6;
    return `<g><path d="M0 0v${-h}" stroke="#7a4f2c" stroke-width="3.4" stroke-linecap="round"/><g transform="translate(0 ${-h})"><g class="vn-wave"><path d="M0 0${rep(6, (k) => `l${R1(n)} ${k % 2 ? 4 : -4}`)}${rep(6, (k) => `l${k % 2 ? -5 : 5} ${R1(n)}`)}${rep(6, (k) => `l${R1(-n)} ${k % 2 ? -4 : 4}`)}z" fill="#2a7ab8" ${o(1.2)}/>${[['#f2b632', .8], ['#d8372c', .6], ['#3c9a48', .4], ['#f7e9c0', .2]].map(([c, k]) => `<rect x="${R1((q * (1 - k)) / 2)}" y="${R1((q * (1 - k)) / 2)}" width="${R1(q * k)}" height="${R1(q * k)}" fill="${c}"/>`).join('')}</g></g></g>`;
  };
  P.denlong = (c) => `<g class="vn-swing"><path d="M0-4V8" ${o(1.4)}/><path d="M-7 8h14v4H-7zM-7 38h14v4H-7z" fill="#f2b632" ${o(1.1)}/><path d="M-7 12h14q16 13 0 26H-7q-16-13 0-26z" fill="${c || '#d8372c'}" ${o(1.4)}/><path d="M0 12v26M-5 12q-8 13 0 26M5 12q8 13 0 26" stroke="#ffe69a" stroke-width="1.2" fill="none"/><path d="M0 42v13M-3 42v9M3 42v9" stroke="#d8372c" stroke-width="1.6"/></g>`;
  P.ongsao = (c) => `<g class="vn-swing"><path d="M0 34V92" stroke="#7a4f2c" stroke-width="4" stroke-linecap="round"/><circle r="37" fill="none" stroke="#f2b632" stroke-width="4"/><path d="${star(0, 0, 36, 5, .45)}" fill="${c || '#d8372c'}" ${o(1.7)}/><path d="${star(0, 0, 18, 5, .45)}" fill="#ffd95e"/>${rep(5, (k) => `<path d="M0-41v-9" stroke="#f08a24" stroke-width="4" stroke-linecap="round" transform="rotate(${k * 72 + 36})"/>`)}</g>`;
  P.dentroi = () => `<g><path d="M-13-32q13-12 26 0l-4 32H-9z" fill="#f9a13c" stroke="#b4552f" stroke-width="1.5"/><path d="M-6-4q6-16 12 0z" fill="#ffe27a"/></g>`;
  P.hoa = (c, c2) => `<g><path d="${rep(5, (k) => { const a = (k * 72 * Math.PI) / 180, x = R1(Math.sin(a) * 5.2), y = R1(-Math.cos(a) * 5.2); return `M${R1(x - 4.4)} ${y}a4.4 4.4 0 1 0 8.8 0 4.4 4.4 0 1 0-8.800 0z`; })}" fill="${c}" stroke="${c2}" stroke-width=".8"/><circle r="2.5" fill="#f2b632"/></g>`;
  /** Cành hoa rủ từ góc trên xuống. */
  P.canh = (c, c2) => `<g class="vn-sway-top"><path d="M0 0q60 16 98 54 24 24 66 28M44 18q32-4 58 10M92 48q4 30-6 50M124 72q20-18 50-18" stroke="#6b4327" stroke-width="5" fill="none" stroke-linecap="round"/>${[[30, 6], [52, 26], [70, 12], [84, 36], [104, 24], [100, 58], [118, 68], [88, 78], [84, 98], [138, 58], [146, 84], [164, 76], [174, 52], [62, 40], [128, 86]].map(([x, y], k) => at(P.hoa(c, c2), x, y, k % 3 ? 1 : 1.3)).join('')}</g>`;
  P.caydao = (c, c2) => `<g><path d="M0-26q-4-30 6-50M2-50q-22-12-28-40M4-62q22-14 30-34M6-76q-4-22 2-40M-18-76q-16-2-24-18" stroke="#6b4327" stroke-width="4.4" fill="none" stroke-linecap="round"/>${[[-26, -92], [-42, -94], [-18, -76], [-8, -60], [8, -116], [2, -96], [34, -98], [24, -80], [42, -84], [14, -70], [-30, -108], [18, -104], [-8, -108], [-2, -80], [30, -114], [-34, -80]].map(([x, y]) => at(P.hoa(c, c2), x, y, 1.15)).join('')}<path d="M-22 0h44l-6-26h-32z" fill="#3f6fa8" ${o(1.6)}/><path d="M-12-12q12 6 24 0" stroke="#dfe9f5" stroke-width="2.4" fill="none"/></g>`;
  P.cayneu = () => `<g><path d="M0 0Q-5-120 6-206q8-26 34-24" stroke="#79b04a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M34-231q14-2 20 8M28-229q10-14 24-10" stroke="#458a30" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M40-228v16" ${o(1.4)}/><path d="M32-212h16l-3 22h-10z" fill="#d8372c" ${o(1.3)}/><path d="M36-190v14M44-190v14" stroke="#f2b632" stroke-width="3"/></g>`;
  P.banhchung = () => `<g><path d="M-26-40h52v40h-52z" fill="#4d8a3a" ${o(1.8)}/><path d="M-26-40l8-8h52l-8 8zM26-40l8-8v40l-8 8z" fill="#6aa84a" ${o(1.6)}/><path d="M-9-40v40M9-40v40M-26-27h52M-26-13h52M-9-40l8-8M9-40l8-8M26-27l8-8M26-13l8-8" stroke="#e9d3a2" stroke-width="2.4"/></g>`;
  P.phaohoa = (c, r) => `<g class="vn-firework"><path d="${rep(12, (k) => { const a = (k * Math.PI) / 6; return `M${R1(Math.sin(a) * r * .36)} ${R1(-Math.cos(a) * r * .36)}L${R1(Math.sin(a) * r)} ${R1(-Math.cos(a) * r)}`; })}" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="${R1(r * .3)} ${R1(r * .1)}"/><circle r="4" fill="#fff6c4"/></g>`;
  /** Mây cuộn kiểu chạm khắc đình chùa. */
  P.may = (c = '#fff6e2', l = '#d9a441') => `<g class="vn-cloud"><path d="M-70 20q-22-2-20-20 4-16 22-14 2-24 28-24 20 0 26 16 10-12 26-8 16 4 16 20 22-4 26 12 2 16-18 18z" fill="${c}"/><path d="M-70 4q-4-10 8-10 8 2 6 10M-40-4q-12-2-8-14 8-12 20-4 8 10-2 18M8-2q-6-10 4-16 12-2 14 10M40 6q0-10 10-8 8 4 2 12" stroke="${l}" stroke-width="2.8" fill="none" stroke-linecap="round"/></g>`;

  // ── Di tích, địa danh ──
  P.denhung = () => `<g><path d="M-320 0Q-230-30-160-88T-20-168q36-8 70 20 70 60 130 96t140 52z" fill="#4c8a45" ${o(1.8)}/><path d="M-230-24q60-18 96-62M190-32q-50-22-84-62" stroke="#6aa85a" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="${[[-190, -44], [-150, -78], [-104, -112], [-210, -20], [120, -104], [160, -66], [206, -38], [240, -20], [86, -134]].map(([x, y]) => `M${x} ${y}q-20-4-12-22 0-18 14-18 16 2 14 18 8 18-16 22z`).join('')}" fill="#35703a" ${o(1.2)}/>
    <path d="M-26 0l20-150h16L34 0z" fill="#d6c9ae" ${o(1.6)}/><path d="${rep(12, (k) => `M${R1(-24 + k * 1.55)} ${-6 - k * 12}h${R1(56 - k * 3.5)}`)}" stroke="#a8987a" stroke-width="1.5"/>
    <g transform="translate(2 -150) scale(.66)"><rect x="-64" y="-46" width="128" height="46" fill="#7a3a24" ${o(2)}/>${cols([-62, -24, 24, 62], -48, 0, '#b8402c', 5)}<rect x="-14" y="-36" width="28" height="36" fill="#3a1d12"/><g transform="translate(0 -46)">${roof(84, 46, ...NGOI2)}</g></g></g>`;
  P.khuevan = () => `<g><path d="M-90 0v-10H90V0zM-78-10v-8H78v8z" fill="#cbbfa9" ${o()}/>${[-54, 34].map((x) => `<rect x="${x}" y="-96" width="20" height="78" fill="#c9795a" ${o(1.6)}/><path d="M${x + 5}-86v60M${x + 15}-86v60" stroke="#f0d9b8" stroke-width="2"/>`).join('')}<rect x="-62" y="-110" width="124" height="14" fill="#b8402c" ${o(1.6)}/>
    <rect x="-44" y="-160" width="88" height="50" fill="#b8402c" ${o(1.6)}/><circle cx="0" cy="-135" r="19" fill="#f2cf74" ${o(1.6)}/>${rep(12, (k) => `<path d="M0-142v-11" stroke="#8c2a1c" stroke-width="2.4" transform="rotate(${k * 30} 0 -135)"/>`)}<circle cx="0" cy="-135" r="6.5" fill="#d8372c" ${o(1.1)}/><path d="M-38-154v38M38-154v38" stroke="#f2b632" stroke-width="3"/>
    <g transform="translate(0 -158)">${roof(66, 26, ...NGOI)}</g><rect x="-32" y="-200" width="64" height="17" fill="#b8402c" ${o(1.4)}/><g transform="translate(0 -198)">${roof(50, 24, ...NGOI)}</g></g>`;
  P.cotco = () => `<g><g fill="#b99a78" ${o(1.8)}><path d="M-96 0l5-34H91L96 0zM-68-34l4-30H64l4 30zM-42-64l3-26h78l3 26z"/></g><path d="M-86-12H88M-88-23H86M-62-46h124M-38-76h76" stroke="#927554" stroke-width="1.5" stroke-dasharray="14 4"/><path d="M-10-34v-14q10-10 20 0v14z" fill="#4e3a28" ${o(1.3)}/><path d="M-17-90l4-74h26l4 74z" fill="#c9ab87" ${o(1.7)}/><path d="M-7-90l2-74M7-90l-2-74" stroke="#927554" stroke-width="1.5"/><path d="${rep(4, (k) => `M0 ${-102 - k * 14}v5`)}" ${o(2.4)}/><rect x="-18" y="-182" width="36" height="18" fill="#c9ab87" ${o(1.5)}/><path d="M-20-182h40l-6-8h-28z" fill="#927554" ${o(1.3)}/><g transform="translate(0 -190)">${P.co(66, 72)}</g></g>`;
  /** Cổng thành 5 cửa vòm. Mặc định: Ngọ Môn (Huế), ngói vàng. thanh = true: cổng thành Thăng Long thế kỷ 18, ngói đỏ, 1 lầu. */
  P.ngomon = (thanh) => `<g><path d="M-210 0l8-82h404l8 82z" fill="#b08a68" ${o(2)}/><path d="M-204-20h408M-203-40h406M-202-60h404" stroke="#8d6a4a" stroke-width="1.4" stroke-dasharray="20 5"/>${[[-150, 17, 46], [-62, 20, 54], [0, 24, 60], [62, 20, 54], [150, 17, 46]].map(([x, w, h]) => `<path d="M${x - w} 0v${-h + w}q${w} ${-w * 1.2} ${w * 2} 0V0z" fill="#3d2a1e" ${o(1.6)}/>`).join('')}
    <path d="M-206-82h412v-9h-412z" fill="#d8c39a" ${o(1.5)}/>${thanh ? '' : `${cols([-176, -146, -116, 176, 146, 116], -126, -91, '#b8402c', 3.4)}<g transform="translate(-146 -124)">${roof(46, 24, ...VANG)}</g><g transform="translate(146 -124)">${roof(46, 24, ...VANG)}</g>`}
    <rect x="-78" y="-132" width="156" height="41" fill="#8c2f20" ${o(1.4)}/>${cols([-76, -46, -16, 16, 46, 76], -134, -91, '#c24a32', 3.6)}<g transform="translate(0 -130)">${roof(98, 24, ...(thanh ? NGOI2 : VANG))}</g><rect x="-52" y="-168" width="104" height="17" fill="#8c2f20" ${o(1.3)}/><g transform="translate(0 -166)">${roof(74, 34, ...(thanh ? NGOI2 : VANG))}</g></g>`;
  P.chuacau = () => `<g><path d="M-150 0v-34h300V0h-26q-4-24-30-24T62 0H30Q26-24 0-24T-30 0h-32q-6-24-32-24T-124 0z" fill="#c9b08a" ${o(1.8)}/><rect x="-126" y="-78" width="252" height="44" fill="#a8483a" ${o(1.6)}/>${rep(8, (k) => `<rect x="${-116 + k * 30}" y="-70" width="20" height="28" fill="#5e2219" ${o(1)}/><path d="M${-106 + k * 30}-70v28M${-116 + k * 30}-56h20" stroke="#c9795a" stroke-width="1.4"/>`)}<path d="M-130-40h260v6h-260z" fill="#e2c48d" ${o(1.2)}/>
    <g transform="translate(0 -76)">${roof(146, 40, ...NAU)}</g><g transform="translate(0 -100)">${roof(44, 32, ...NAU)}</g></g>`;
  /** Dãy nhà phố cổ tường vàng, n căn. */
  P.phoco = (n) => `<g>${rep(n, (k) => {
    const x = -n * 44 + k * 88, h = [112, 96, 122, 104][k % 4], c = ['#f2c14e', '#eeb23c', '#f5cf72', '#e8a93a'][k % 4];
    return `<rect x="${x}" y="${-h}" width="88" height="${h}" fill="${c}" ${o(1.7)}/><path d="M${x - 5} ${-h}h98l-11-21H${x + 6}z" fill="#8a5240" ${o(1.6)}/><path d="M${x + 4} ${-h - 6}h80M${x + 8} ${-h - 13}h72" stroke="#673a2c" stroke-width="1.4" stroke-dasharray="6 4"/><path d="M${x + 14} ${-h + 13}h22v26h-22zM${x + 25} ${-h + 13}v26M${x + 52} ${-h + 13}h22v26h-22zM${x + 63} ${-h + 13}v26" fill="#3f7a5a" ${o(1.2)}/><rect x="${x + 12}" y="-46" width="64" height="46" fill="#6b3a24" ${o(1.4)}/><path d="M${x + 28}-46V0M${x + 44}-46V0M${x + 60}-46V0" stroke="#a8693f" stroke-width="1.6"/><path d="M${x + 4}-48h80l5 10H${x - 1}z" fill="${k % 2 ? '#c9533b' : '#3f8a86'}" ${o(1.3)}/>`;
  })}</g>`;
  P.dinhdoclap = () => `<g><path d="M-190 0v-12h380V0z" fill="#d8d2c4" ${o()}/><rect x="-172" y="-96" width="344" height="84" fill="#f7f3e8" ${o(1.8)}/><path d="M-172-70h344M-172-42h344" stroke="#cfc8b6" stroke-width="5"/><path d="${rep(22, (k) => `M${R1(-164 + k * 15.2)}-92h7v46h-7z`)}" fill="#8fa9b5" ${o(.8)}/><path d="${rep(12, (k) => `M${R1(-160 + k * 27.6)}-38h15v26h-15z`)}" fill="#6d8792" ${o(.9)}/><rect x="-58" y="-118" width="116" height="106" fill="#fffdf6" ${o(1.8)}/><path d="${rep(7, (k) => `M${-49 + k * 15}-108h8v50h-8z`)}" fill="#8fa9b5" ${o(.8)}/><rect x="-26" y="-46" width="52" height="34" fill="#5b7480" ${o(1.2)}/><path d="M-70-52H70v7H-70z" fill="#e6dfcd" ${o(1.3)}/><rect x="-34" y="-134" width="68" height="16" fill="#f7f3e8" ${o(1.5)}/><g transform="translate(0 -134)">${P.co(74, 66)}</g></g>`;
  P.haidang = () => `<g><path d="M-150 0q10-26 60-30 60-14 120-4 90 0 124 34z" fill="#e8cf95" ${o(1.8)}/><path d="M-120-6q30-12 60-12M60-10q40-2 62 4" stroke="#c9a964" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-24-30l7-124h34l7 124z" fill="#fffdf6"/><path d="M-21.500-62l1.600-28h39.800l1.600 28zM-18.700-112l1.300-22h34.800l1.300 22z" fill="#d8372c"/><path d="M-24-30l7-124h34l7 124z" fill="none" ${o(1.8)}/><rect x="-22" y="-162" width="44" height="8" fill="#5c6a78" ${o(1.4)}/><rect x="-12" y="-184" width="24" height="22" fill="#ffe27a" ${o(1.4)}/><path d="M-16-184h32L0-200z" fill="#d8372c" ${o(1.4)}/><rect x="-7" y="-48" width="14" height="18" rx="6" fill="#5c6a78" ${o(1.2)}/>
    <g transform="translate(84 -26)"><path d="M-17 0l3-46q14-12 28 0l3 46z" fill="#d9d4c6" ${o(1.6)}/><rect x="-9" y="-38" width="18" height="12" fill="#da251d" ${o(.9)}/><path d="${star(0, -32, 4, 5, .382)}" fill="#ffde00"/><path d="M-8-20H8M-8-14H8M-6-8H6" stroke="#7d776a" stroke-width="1.8"/></g><g transform="translate(-92 -26)">${P.co(96, 56)}</g></g>`;

  // ── Thuyền, trận mạc, hội ──
  P.buom = (c) => `<g class="vn-bob"><path d="M-12-12v-112M28-14v-84" ${o(3.4)}/><path d="M-62-16q60 16 128-4-8 26-30 28h-70q-22-4-28-24z" fill="#8a5a34" ${o(1.8)}/><path d="M-52-8q58 12 106-2" stroke="#b98350" stroke-width="3" fill="none"/><path d="M-10-122q42 26 20 100-24 4-40-2 18-52 20-98zM30-96q28 22 14 74-16 2-26 0 10-40 12-74z" fill="${c || '#b4552f'}" ${o(1.7)}/><path d="M4-96l-18 4M14-72l-30 4M14-48l-38 4M42-74l-16 2M46-50l-22 2" stroke="#6b3522" stroke-width="1.6"/></g>`;
  /** Ghe ngo: thân dài, mũi lái cong vút, hàng tay chèo. */
  P.ghengo = (c, n) => {
    const N = n || 9, L = N * 19;
    return `<g class="vn-bob">${rep(N, (k) => { const x = R1(-L + 24 + k * ((L * 2 - 48) / (N - 1))); return `<path class="vn-oar" d="M${x + 6}-28l-16 44" stroke="#7a4f2c" stroke-width="3" stroke-linecap="round"/><path d="M${x - 7}-8v-20q8-8 15 0v20z" fill="${c || '#f2b632'}" ${o(1.3)}/><circle cx="${x + 2}" cy="-38" r="8" fill="${['#efc39a', '#e2ab7e'][k % 2]}" ${o(1.3)}/><path d="M${x - 7}-40q8-12 18-1z" fill="#d8372c" ${o(1.1)}/>`; })}
    <path d="M${-L - 44}-46q18 34 60 34h${L * 2 - 34}q42 0 62-36 10 2 8 8-20 44-66 48h${-L * 2 + 24}q-52-2-74-44-2-8 10-10z" fill="#2f6b52" ${o(2)}/><path d="M${-L - 26}-16q16 12 46 12h${L * 2 - 46}q32 0 52-14" stroke="#f2cf74" stroke-width="4" fill="none" stroke-dasharray="12 7"/><circle cx="${L + 30}" cy="-20" r="5" fill="#fffdf6" ${o(1.2)}/><circle cx="${L + 31}" cy="-20" r="2" fill="#1d1713"/></g>`;
  };
  P.coc = () => `<g>${[[-70, 46, -8], [-44, 66, 5], [-20, 52, -3], [8, 72, 7], [36, 56, -6], [62, 64, 4]].map(([x, h, a]) => `<g transform="translate(${x} 0) rotate(${a})"><path d="M-7 0v${-h + 16}h14V0z" fill="#7d5634" ${o(1.6)}/><path d="M-7 ${-h + 18}L0 ${-h - 4}l7 22z" fill="#8f979f" ${o(1.5)}/><path d="M-2-6v${-h + 28}" stroke="#5d3d22" stroke-width="1.5"/></g>`).join('')}<path d="M-92 0q12-7 24 0t24 0 24 0 24 0 24 0 24 0 24 0" stroke="#e8f6fb" stroke-width="3.4" fill="none" stroke-linecap="round"/></g>`;
  /** Voi trận có bành, lọng (đầu quay sang phải). */
  P.voi = () => `<g><path d="M-62-38l-4 38h24l4-34zM26-38l2 38h24l4-40z" fill="#767b86" ${o(2)}/><path class="vn-tail" d="M-84-76q-16 18-10 40" stroke="#767b86" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="#8d929c" ${o(2)}><path d="M-38-36l-2 36h25l3-32zM4-34l2 34h25l2-36z"/><path d="M-84-74q4-42 54-44h50q46 2 50 44 2 34-22 44-50 12-104 0-28-8-28-44z"/><path d="M50-104q10-28 40-24 28 6 26 36-2 22-16 26 2 30 18 36-16 12-28-4-8-16-6-34-24-2-34-36z"/></g><path d="M58-106q-18 4-18 28 6 22 26 18 12-22-8-46z" fill="#a9aeb8" ${o(1.7)}/><circle cx="94" cy="-96" r="3.2" fill="#1d1713"/><path d="M98-66q18 10 32-6-4-2-8 1-12 6-22-1z" fill="#fffdf6" ${o(1.3)}/>
    <path d="M-46-118q36-10 72 0l6 46q-42 12-84 0z" fill="#c8322a" ${o(1.7)}/><path d="M-51-82q40 12 82 0" stroke="#f2b632" stroke-width="5" fill="none" stroke-dasharray="7 5"/><path d="M-36-120v-22h52v22z" fill="#8a4a2c" ${o(1.6)}/><path d="M-36-132h52" stroke="#f2b632" stroke-width="2.6"/><path d="M-10-142v-40" ${o(3)}/><path d="M-46-178q36-34 72 0-36 8-72 0z" fill="#f2b632" ${o(1.7)}/><path d="M-46-178v9M-28-174v9M-10-173v9M8-174v9M26-178v9" stroke="#c8322a" stroke-width="3.4" stroke-linecap="round"/><path d="M80-128q12-10 26-1l-5 10q-10-5-18 0z" fill="#f2b632" ${o(1.3)}/></g>`;
  /** Ngựa sắt Thánh Gióng phi, phun lửa; người cưỡi mặc giáp, cầm khóm tre. */
  P.ngua = () => `<g><g class="vn-fire"><path d="M122-120q34-10 70 6-24 0-30 10 18 0 26 12-36 2-66-12z" fill="#f08a24"/><path d="M122-116q24-4 44 4-20 4-42 4z" fill="#ffd95e"/></g><path class="vn-tail" d="M-74-86q-36-12-46 16 18-10 44 0" fill="#3b434d" ${o(1.6)}/><g fill="#5a636e" ${o(2.2)}><path d="M-60-58q-34 10-46 40l10 8q16-18 44-24zM-40-52q-20 26-18 46l12 2q6-22 24-38z"/></g><g fill="#75808d" ${o(2.2)}><path d="M36-60q30 2 44-18l12 6q-12 30-50 30zM30-56q30 14 52 6l4 12q-34 16-62-6z"/><path d="M-76-84q10-18 42-16 24 4 42-2 12-32 62-42 10-14 18-12l-2 14q28 8 40 26-4 12-16 10-16-10-30-6-4 18-18 36-6 18-38 18-30 8-56 2-26-6-44-28z"/></g><path d="M22-106q12-28 48-38M12-98q2-26 34-42" stroke="#3b434d" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="96" cy="-126" r="3.4" fill="#ffd95e"/>
    <path d="M-34-100h40l6 24h-52z" fill="#b8402c" ${o(1.6)}/><path d="M-22-104q-2-34 12-44 16 4 18 42z" fill="#c9982f" ${o(1.9)}/><path d="M-14-106l10 34 13-4-4-32z" fill="#8a6a20" ${o(1.7)}/><path d="M2-138L58-206" stroke="#79b04a" stroke-width="7" stroke-linecap="round"/><path d="M46-190q22-2 30-14-18-4-30 14zM54-200q-4-20 6-28 8 16-6 28zM38-182q-16-10-14-22 14 4 14 22z" fill="#458a30"/><path d="M-6-138q8 8 18 4" stroke="#efc39a" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="-5" cy="-160" r="13" fill="#efc39a" ${o(1.9)}/><path d="M-19-160q0-18 14-19 15 1 14 18-14-7-28 1zM-5-179v-12" fill="#c9982f" ${o(1.7)}/><circle cx="2" cy="-156" r="1.7" fill="#1d1713"/></g>`;
  P.xetho = () => `<g><g fill="none" stroke="#2f3740" stroke-width="4"><circle cx="-44" cy="-24" r="23"/><circle cx="48" cy="-24" r="23"/></g><g stroke="#8d97a3" stroke-width="1.2">${rep(6, (k) => `<path d="M-44-24v-21" transform="rotate(${k * 60} -44 -24)"/><path d="M48-24v-21" transform="rotate(${k * 60} 48 -24)"/>`)}</g><path d="M-44-24l26-38h44l22 38M-18-62L4-26 26-62M4-26h-48M26-62l-4-18 16-4" stroke="#2f3740" stroke-width="4" fill="none" stroke-linejoin="round"/><g fill="#8b9a56" ${o(1.7)}><path d="M-50-34q-4-26 12-28h24q16 4 10 28-22 8-46 0zM2-34q-4-26 12-28h16q16 4 10 28-18 8-38 0z"/><path d="M-40-62q-6-28 14-30h32q18 6 12 30-28 6-58 0z"/></g><path d="M-32-58v22M-20-58v22M14-58v22M26-58v22M-20-90v26M-4-90v26" stroke="#5d6a35" stroke-width="2"/><path d="M22-80l22-34" stroke="#79b04a" stroke-width="4.4" stroke-linecap="round"/></g>`;
  P.hamdb = () => `<g><path d="M-260 0q30-60 110-72 60-32 130-18 80-10 120 30 80 14 130 60z" fill="#8c7a4a" ${o(1.8)}/><path d="M-200-20q60-34 110-30M60-40q60 0 96 26" stroke="#a8955e" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-76-60q4-46 76-48 72 2 76 48z" fill="#7d7f72" ${o(1.9)}/><path d="${rep(6, (k) => `M${-56 + k * 22}-64v-${[20, 34, 40, 40, 34, 20][k]}`)}" stroke="#5e6056" stroke-width="2.4"/><path d="M-18-60v-22q18-14 36 0v22z" fill="#2f2a22" ${o(1.6)}/>${rep(9, (k) => `<ellipse cx="${-76 + k * 19}" cy="-58" rx="12" ry="6.5" fill="#cbb583" ${o(1.2)}/>`)}<g transform="translate(0 -106)">${P.co(82, 72)}</g></g>`;
  P.trongho = () => `<g><path d="M-30 0l12-30M30 0L18-30M-34-8h68" ${o(5)}/><path d="M-40-64q-6 22 8 40h64q14-18 8-40-6-20-12-22h-56q-6 2-12 22z" fill="#c8322a" ${o(1.9)}/><ellipse cx="0" cy="-84" rx="30" ry="8" fill="#f3e3b4" ${o(1.7)}/><path d="M-36-72h72M-33-32h66" stroke="#f2b632" stroke-width="3.4" stroke-dasharray="1 8" stroke-linecap="round"/><g class="vn-drumstick"><path d="M8-92l34-30" ${o(4)}/><circle cx="7" cy="-91" r="5" fill="#f2b632" ${o(1.2)}/></g></g>`;
  // Chim Lạc như trên mặt trống đồng: mỏ dài, mào, cánh xoè, đuôi dài (quay sang phải)
  const LAC = '<path d="M48-8Q32-15 20-12 14-22 2-23q6 7 6 13Q-6-13-22-6q-20-2-40 8 24 0 42 2 14 8 28 2 10-4 14-10 10-2 26-4z"/><path d="M0-9Q-8-36-36-40q4 22 22 34zM2 3q-6 20-30 26 4-18 16-27z"/>';
  P.chimlac = (c) => `<g class="vn-flap" fill="${c || '#b07a34'}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round">${LAC}</g>`;
  /** Mặt trống đồng: sao 14 cánh, vành răng cưa, 8 chim Lạc bay ngược chiều kim đồng hồ. */
  P.trongdong = (r, c, c2) => {
    const a = c || '#a8783a', b = c2 || '#5f3f1c';
    return `<g><circle r="${r}" fill="${a}" stroke="${b}" stroke-width="${R1(r * .03)}"/>${[.93, .84, .6, .54, .34].map((k) => `<circle r="${R1(r * k)}" fill="none" stroke="${b}" stroke-width="${R1(r * .014)}"/>`).join('')}<circle r="${R1(r * .885)}" fill="none" stroke="${b}" stroke-width="${R1(r * .06)}" stroke-dasharray="${R1(r * .05)} ${R1(r * .0427)}"/><circle r="${R1(r * .57)}" fill="none" stroke="${b}" stroke-width="${R1(r * .04)}" stroke-dasharray="${R1(r * .03)} ${R1(r * .03)}"/><path d="${star(0, 0, r * .32, 14, .42)}" fill="${b}"/><circle r="${R1(r * .1)}" fill="${a}"/><g fill="${b}">${rep(8, (k) => `<g transform="rotate(${k * 45}) translate(0 ${R1(-r * .71)}) scale(${R1(r * .42) / -100} ${R1(r * .42) / 100})">${LAC}</g>`)}</g></g>`;
  };
  P.bocau = () => `<g class="vn-flap"><path d="M30-4q-10-8-20-4-6-22-26-30 0 16 8 28-18-2-30 8 14 4 26 3 8 12 24 8 10-4 12-10z" fill="#fffdf6" ${o(1.4)}/><circle cx="20" cy="-4" r="1.4" fill="#1d1713"/></g>`;
  P.hauau = () => `<path class="vn-flap" d="M-24-6q14-12 24 4 10-16 24-4-14-2-24 12-10-14-24-12z" fill="#fffdf6" ${o(1.3)}/>`;
  P.dieu = () => `<g class="vn-swing"><path d="M0 6q-12 20 4 36t-4 34" stroke="#f2b632" stroke-width="4" fill="none"/><path d="M0-30q42 6 54 34-30-14-54 2-24-16-54-2 12-28 54-34z" fill="#d8372c" ${o(1.6)}/><path d="M0-30V6M-30-16Q-16-4-14 2M30-16Q16-4 14 2" ${o(1.3)} fill="none"/><path d="M-9-15h18" stroke="#f2b632" stroke-width="5" stroke-linecap="round"/></g>`;
  /** Lân múa: đầu lân + thân vải, 2 người múa. */
  P.lan = () => `<g class="vn-dance"><path d="M-84-20l-4 20h13l5-20zM-58-20l2 20h13l-1-20zM10-20l-5 20h13l4-20zM32-22l4 22h13l-3-22z" fill="#f2b632" ${o(1.8)}/><path d="M-96-58q-24-12-18-36 14 4 26 22z" fill="#f2b632" ${o(1.5)}/><path d="M-100-40q-6-34 34-40 40-10 84 4l12 48q-40 16-70 4-34 14-58-2z" fill="#d8372c" ${o(1.8)}/><path d="M-92-36q20 14 40 2t40 2 36-2M-80-62q24 12 44 0t44 2" stroke="#f2b632" stroke-width="6" fill="none" stroke-linecap="round"/>
    <g ${o(1.9)}><path d="M30-96q6-26 24-18-4 10-2 14M78-96q14-18 24-4-10 4-14 16" fill="#3c9a48"/><path d="M14-48q-8-46 34-54 46-4 50 34 2 18-10 28-34 16-64 6-8-4-10-14z" fill="#f2b632"/><circle cx="50" cy="-74" r="12" fill="#fffdf6"/><circle cx="80" cy="-74" r="11" fill="#fffdf6"/><path d="M30-44q34 18 64-2-4 22-30 24-26 0-34-22z" fill="#8c1f18"/><circle cx="66" cy="-54" r="7" fill="#d8372c"/></g><circle cx="53" cy="-73" r="5" fill="#1d1713"/><circle cx="82" cy="-73" r="5" fill="#1d1713"/><path d="M38-90q12-8 22 0M72-90q10-8 20 0" stroke="#d8372c" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M34-40q30 14 58-2" stroke="#fffdf6" stroke-width="6" fill="none" stroke-dasharray="6 3"/><path d="M34-28q4 18 14 8 8 14 16 0 10 12 16-4" fill="#fffdf6" ${o(1.3)}/></g>`;
  /** Rồng chầu ngọc kiểu thời Lý: thân rắn uốn khúc nhỏ dần về đuôi, vảy, vây lưng hình lửa, 4 chân 3 móng, sừng, bờm, râu dài.
      Đầu bên phải, ngọc trước miệng. Nhóm vn-rhead · vn-rleg · vn-rtail · vn-ngoc · vn-rrau cử động nhẹ ở css/arena-viet.css. */
  P.rong = (c) => {
    const col = c || '#e3a92c', dk = '#b47a16', bel = '#f7e0a0', fin = '#c8402f', fin2 = '#8f2a1c', N = 60;
    const pt = (t) => {
      const x = -214 + t * 330, a = 10 + 22 * Math.sin(Math.PI * Math.min(1, t * 1.1)), ph = t * Math.PI * 3.3 - .3;
      return { x, y: -84 + Math.sin(ph) * a - t * 10, w: 2.2 + 12.5 * Math.pow(Math.min(t, .86) / .86, .75) - (t > .9 ? (t - .9) * 30 : 0) };
    };
    const S = [];
    for (let k = 0; k <= N; k++) {
      const t = k / N, q = pt(t), q0 = pt(Math.max(0, t - .004)), q1 = pt(Math.min(1, t + .004)), l = Math.hypot(q1.x - q0.x, q1.y - q0.y) || 1;
      S.push({ t, x: q.x, y: q.y, w: q.w, nx: (q1.y - q0.y) / l, ny: (q0.x - q1.x) / l, tx: (q1.x - q0.x) / l, ty: (q1.y - q0.y) / l });
    }
    const off = (s, d) => `${R1(s.x + s.nx * d)} ${R1(s.y + s.ny * d)}`; // d > 0: phía lưng (pháp tuyến hướng lên), d < 0: phía bụng
    const top = S.map((s) => off(s, s.w)), bot = S.map((s) => off(s, -s.w));
    const body = `M${top.join('L')}L${bot.reverse().join('L')}z`;
    const belly = `M${S.map((s) => off(s, -s.w * .2)).join('L')}L${S.map((s) => off(s, -s.w)).reverse().join('L')}z`;
    const scute = S.filter((s, k) => k % 2 && k > 3 && k < N - 2).map((s) => `M${off(s, -s.w * .22)}L${off(s, -s.w * .95)}`).join('');
    // Vảy: hai hàng vòng cung nhỏ trên lưng, quay về phía đuôi
    const vay = S.filter((s, k) => k > 4 && k < N - 3 && s.w > 5).map((s, k) => [.62, .2].map((f, j) => {
      const d = s.w * f + (k % 2 ? 0 : 0), r = Math.max(1.6, s.w * .2), cx = s.x + s.nx * d - s.tx * (j ? r : 0), cy = s.y + s.ny * d - s.ty * (j ? r : 0);
      return `M${R1(cx + s.nx * r)} ${R1(cy + s.ny * r)}q${R1(-s.tx * r * 1.6)} ${R1(-s.ty * r * 1.6)} ${R1(-s.nx * r * 2)} ${R1(-s.ny * r * 2)}`;
    }).join('')).join('');
    // Vây lưng hình lửa, ngả về đuôi
    const vayLung = S.filter((s, k) => k % 2 === 0 && k > 2 && k < N - 4).map((s, k) => {
      const h = 4 + s.w * (k % 2 ? .75 : 1.1), b0 = off(s, s.w * .9), bx = s.x - s.tx * 5.5 + s.nx * s.w * .9, by = s.y - s.ty * 5.5 + s.ny * s.w * .9;
      const tx = s.x - s.tx * (6 + h * .7) + s.nx * (s.w + h), ty = s.y - s.ty * (6 + h * .7) + s.ny * (s.w + h);
      return `M${b0}Q${R1(s.x + s.nx * (s.w + h * .8))} ${R1(s.y + s.ny * (s.w + h * .8))} ${R1(tx)} ${R1(ty)}Q${R1(bx + s.nx * h * .3)} ${R1(by + s.ny * h * .3)} ${R1(bx)} ${R1(by)}z`;
    }).join('');
    // Chân: đùi, cẳng, túm lông lửa ở khuỷu, bàn 3 móng. far: chân phía xa (vẽ sau thân, tối hơn)
    const chan = (t, far, fw) => {
      const s = S[Math.round(t * N)], [x, y] = [s.x - s.nx * s.w * .6, s.y - s.ny * s.w * .6], dx = fw ? 1 : -1, cc = far ? dk : col;
      const kx = x + dx * 10, ky = y + 18, fx = kx + dx * 14, fy = ky + 8;
      return `<g class="vn-rleg"><path d="M${R1(x - 6)} ${R1(y)}Q${R1(kx - 8)} ${R1(ky - 2)} ${R1(kx - 3)} ${R1(ky + 5)}L${R1(fx)} ${R1(fy + 4)}L${R1(fx + dx * 2)} ${R1(fy - 4)}L${R1(kx + 4)} ${R1(ky - 4)}Q${R1(x + 8)} ${R1(y + 4)} ${R1(x + 6)} ${R1(y - 2)}z" fill="${cc}" ${o(1.4)}/>`
        + `<path d="M${R1(kx - 3)} ${R1(ky + 2)}q${-dx * 10} 4 ${-dx * 16} 0 ${dx * 6} 0 ${dx * 8}-4 ${-dx * 8} 2 ${-dx * 12} 10 ${dx * 8}-2 ${dx * 16}-2z" fill="${far ? fin2 : fin}" ${o(1.1)}/>`
        + `<path d="M${R1(fx)} ${R1(fy - 3)}l${dx * 9}-5M${R1(fx + dx)} ${R1(fy)}l${dx * 10} 1M${R1(fx)} ${R1(fy + 3)}l${dx * 7} 6" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`
        + `<path d="M${R1(fx)} ${R1(fy - 3)}l${dx * 9}-5M${R1(fx + dx)} ${R1(fy)}l${dx * 10} 1M${R1(fx)} ${R1(fy + 3)}l${dx * 7} 6" stroke="#fffdf6" stroke-width="1" stroke-linecap="round"/></g>`;
    };
    // Đuôi: chùm vây lửa
    const e = S[0];
    const duoi = `<g class="vn-rtail"><path d="M${R1(e.x + 2)} ${R1(e.y)}q-14-20-34-18 14 6 18 14-18-6-30 4 16 0 22 6-16 4-22 18 18-10 32-8 10-2 16-12z" fill="${fin}" ${o(1.3)}/><path d="M${R1(e.x - 4)} ${R1(e.y - 2)}q-10-8-22-8M${R1(e.x - 4)} ${R1(e.y + 2)}q-12 2-20 10" stroke="${fin2}" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`;
    // Đầu: gốc ở cổ, nhìn sang phải, hơi ngẩng
    const h = S[N], ang = R1(Math.atan2(h.ty, h.tx) * 180 / Math.PI - 6);
    const dau = `<g transform="translate(${R1(h.x)} ${R1(h.y)}) rotate(${ang})"><g class="vn-rhead">`
      + `<path d="M2-12q-20-22-46-18 18 4 26 14-26-8-42 4 22 0 32 8-22 2-34 18 24-10 38-6-12 8-14 22 14-14 30-14z" fill="${fin}" ${o(1.4)}/>` // bờm
      + `<path d="M-2-6q-14-6-30-2M-4 0q-12 2-22 10" stroke="${fin2}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
      + `<path d="M14-22q-10-20-34-30 8 8 12 14-12-4-20-2 12 4 18 10-6 2-10 8 14-6 24-2z" fill="${bel}" ${o(1.4)}/><path d="M24-24q-4-22-24-36 4 10 6 16" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M24-24q-4-22-24-36 4 10 6 16" stroke="${bel}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` // sừng
      + `<path d="M14 8q-16 8-28 24 10-4 18-3-8 8-8 18 8-9 17-11-1 8 3 14 5-11 13-18 1 6 5 9 2-11 3-23z" fill="${fin}" ${o(1.3)}/>` // râu cằm
      + `<path d="M-2 8Q-6-16 14-24q16-6 30-2 12 4 22 2 14-2 22 4 8 2 12-4 6 2 6 10-1 8-10 9-14 2-26 4-10 2-14 6-8 4-18 4-14 2-22 0-10-2-16-10z" fill="${col}" ${o(1.8)}/>` // sọ + hàm trên
      + `<path d="M70-19q3-7 9-5 4 3 0 7-3 2-5-1" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M56-25q6-6 12-2" stroke="${dk}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` // lỗ mũi xoáy
      + `<path d="M28 10q20 2 36 0 12-2 20 4-4 10-20 10-20 0-34-6z" fill="${col}" ${o(1.7)}/>` // hàm dưới
      + `<path d="M32 9q18 4 40 2 6 0 10 2-14 4-28 4-14 0-22-8z" fill="${fin2}"/><path d="M50 13q16 2 26-2-2 8-12 8-10 0-14-6z" fill="#e8667a"/>` // miệng, lưỡi
      + `<path d="M46 3l3 6 3-6M62 2l3 6 3-6M44 14l3-5 3 5M60 15l3-5 3 5" fill="#fffdf6" ${o(.9)}/>` // răng nanh
      + `<path d="M29-13q11-9 25-2-10 6-25 2z" fill="#fff4c8" ${o(1.3)}/><circle cx="43" cy="-12.4" r="3.4" fill="${fin}"/><circle cx="43.4" cy="-12.4" r="1.6" fill="#1d1713"/>` // mắt
      + `<path d="M22-26q18-4 36 9" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M24-27q-6-8 0-14M34-27q-2-9 4-14M44-24q0-8 6-11" stroke="${fin}" stroke-width="2.8" fill="none" stroke-linecap="round"/>` // mày lửa xếch
      + `<path d="M10 0q6-4 12 0M14 6q6-4 12 0M6-8q6-4 12 0" stroke="${dk}" stroke-width="1.5" fill="none" stroke-linecap="round"/>` // vảy má
      + `<g class="vn-rrau"><path d="M70-10q20 6 22 22-2 14 16 18M66-6q10 18-2 30-10 10 4 22" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M70-10q20 6 22 22-2 14 16 18M66-6q10 18-2 30-10 10 4 22" stroke="${bel}" stroke-width="1" fill="none" stroke-linecap="round"/></g>` // râu
      + `</g></g>`;
    // Ngọc: hạt tròn có quầng lửa, đặt trước miệng
    const nx = R1(h.x + 116), ny = R1(h.y - 30);
    const ngoc = `<g transform="translate(${nx} ${ny})"><g class="vn-ngoc"><path d="${rep(8, (k) => { const a = k * Math.PI / 4; return `M${R1(Math.cos(a) * 10)} ${R1(Math.sin(a) * 10)}Q${R1(Math.cos(a + .5) * 22)} ${R1(Math.sin(a + .5) * 22)} ${R1(Math.cos(a + .9) * 11)} ${R1(Math.sin(a + .9) * 11)}`; })}" fill="${fin}" ${o(1.1)}/><circle r="11" fill="#fff4c8" ${o(1.5)}/><path d="M-5-4q3-5 8-4" stroke="#fffdf6" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M-7 5q6 5 13 1" stroke="${col}" stroke-width="2" fill="none" stroke-linecap="round"/></g></g>`;
    return `<g>${ngoc}${chan(.34, true, false)}${chan(.8, true, true)}<path d="${vayLung}" fill="${fin}" ${o(1)}/>${duoi}`
      + `<path d="${body}" fill="${col}" ${o(1.9)}/><path d="${belly}" fill="${bel}"/><path d="${scute}" stroke="${dk}" stroke-width="1.2" fill="none"/>`
      + `<path d="${vay}" stroke="${dk}" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="${body}" fill="none" ${o(1.9)}/>`
      + `${chan(.28, false, false)}${chan(.74, false, true)}${dau}</g>`;
  };

  global.EduArenaVietParts = { P, INK, o, rep, at, R1, star };
})(typeof window !== 'undefined' ? window : globalThis);
