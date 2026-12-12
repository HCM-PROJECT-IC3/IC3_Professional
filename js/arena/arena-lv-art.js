/* ============================================================
   js/arena/arena-lv-art.js — tranh Linh vật của Đấu trường, vẽ tay bằng SVG theo lối hoạt hình cổ điển:
   nét mực dày, tay găng trắng, chân giày, mắt khuyết; màu bệt, không chuyển màu, không bóng đổ.
   Khung 120×120, chân chạm y = 112. Bộ phận biết cử động mang lớp lv-* (css/arena-lv.css).
     ART[mã]          → nội dung SVG          KIT → bộ nét dùng chung cho arena-lv-mua.js, arena-lv.js
   Thay cho emoji: trên Windows emoji hiện thành hình 3D bóng, lạc khỏi cảnh vẽ phẳng của sân đấu.
   ============================================================ */
(function (global) {
  'use strict';

  const K = '#1f2a37', W = '#fffdf6';
  const C = { do: '#e0442f', cam: '#f08a24', vang: '#f6bd35', la: '#4a9f4e', ngoc: '#2f9c8f', lam: '#2f7fc1', cham: '#344f8c', tim: '#7d5ba6', hong: '#ef8fa6', nau: '#9a6238', be: '#f3d9ad', xam: '#c9d3da', than: '#3d4b5c' };
  const st = (w) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const S = (d, f, w) => `<path d="${d}" fill="${f}" ${st(w || 3)}/>`;
  const F = (d, f) => `<path d="${d}" fill="${f}"/>`;
  const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c || K}" stroke-width="${w || 3}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const E = (x, y, rx, ry, f, w) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${w === 0 ? '' : ' ' + st(w || 3)}/>`;
  const R = (x, y, w, h, r, f, sw) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${sw === 0 ? '' : ' ' + st(sw || 3)}/>`;
  const G = (cls, inner, at) => `<g${cls ? ` class="${cls}"` : ''}${at ? ` transform="${at}"` : ''}>${inner}</g>`;
  /** Nhóm quay quanh 1 điểm (vai, gốc cánh). */
  const piv = (cls, x, y, inner) => `<g class="${cls}" style="transform-origin:${x}px ${y}px">${inner}</g>`;
  const star = (x, y, r, k) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * (k || .48) : r; return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join('L') + 'z';

  // ── Mặt ──
  /** Mắt khuyết: lòng trắng, con ngươi đen có 1 miếng khuyết chỉ hướng nhìn. */
  const eye = (x, y, s, look) => {
    const dx = look === undefined ? 1 : look;
    return `<g transform="translate(${x} ${y}) scale(${s || 1})"><g class="lv-eye"><ellipse rx="6.6" ry="9" fill="#fff" ${st(2.4)}/><ellipse cx="${dx}" cy="1" rx="3.6" ry="5.8" fill="${K}"/><path d="M${dx} 1l${dx < 0 ? -5 : 5}-5.5v4z" fill="#fff"/></g></g>`;
  };
  const eyes = (x, y, gap, s, look) => eye(x - gap, y, s, look) + eye(x + gap, y, s, look);
  const sleepy = (x, y, gap) => L(`M${x - gap - 6} ${y}q6 5 12 0M${x + gap - 6} ${y}q6 5 12 0`, K, 3);
  const smile = (x, y, w) => L(`M${x - w} ${y}q${w} ${w * 1.1} ${w * 2} 0`, K, 2.8);
  const grin = (x, y, w) => `<path d="M${x - w} ${y}q${w} 3 ${w * 2} 0q-1 ${w * 1.5}-${w} ${w * 1.5}t-${w}-${w * 1.5}z" fill="#7c1f2a" ${st(2.6)}/><path d="M${x - w * .5} ${y + w * 1.15}q${w * .5}-${w * .6} ${w} 0q-${w * .5} ${w * .4}-${w} 0z" fill="#f0727c"/>`;
  const smirk = (x, y, w) => L(`M${x - w} ${y + 1}q${w} ${w * .8} ${w * 1.8}-${w * .5}`, K, 2.8);
  const oh = (x, y, r) => E(x, y, r, r * 1.25, '#7c1f2a', 2.4);
  const brow = (x, y, gap, t) => L(`M${x - gap - 6} ${y - t}l12 ${t * 2}M${x + gap + 6} ${y - t}l-12 ${t * 2}`, K, 3);
  const cheek = (x, y, gap, c) => E(x - gap, y, 4, 2.6, c || '#f39a8a', 0) + E(x + gap, y, 4, 2.6, c || '#f39a8a', 0);

  // ── Tay chân ──
  const hand = (x, y, a) => G('', S('M-5 4q-5-1-5-5t5-3q0-5 5-5 7 0 7 7 0 6-6 7-4 1-6-1z', W, 2.4) + L('M1-5v3M4-3v3', K, 1.6), `translate(${x} ${y}) rotate(${a || 0})`);
  /** Tay: đường cong từ vai tới găng. 'lv-wave' = vẫy quanh vai. */
  const arm = (x1, y1, qx, qy, x2, y2, a, cls) => piv(cls || 'lv-arm', x1, y1, L(`M${x1} ${y1}Q${qx} ${qy} ${x2} ${y2}`, K, 4.6) + hand(x2, y2, a));
  const armL = (x, y) => arm(x, y, x - 16, y + 4, x - 11, y + 17, 180);
  const armR = (x, y) => arm(x, y, x + 16, y + 4, x + 11, y + 17, 160);
  const waveR = (x, y) => arm(x, y, x + 17, y + 2, x + 16, y - 18, 10, 'lv-wave');
  const hipL = (x, y) => arm(x, y, x - 20, y + 8, x - 3, y + 17, 60);
  const shoe = (x, c, dir) => S(`M${x - 5 * dir} 104h${7 * dir}q${11 * dir} 0 ${12 * dir} 8h${-19 * dir}z`, c, 2.6);
  const legs = (x1, x2, y, c) => G('lv-legs', L(`M${x1} ${y}V106M${x2} ${y}V106`, K, 4.6) + shoe(x1, c, -1) + shoe(x2, c, 1));
  /** Ống có viền (đuôi, tay thú). */
  const tube = (d, c, w) => L(d, K, (w || 7) + 5) + L(d, c, w || 7);
  const body = (inner) => G('lv-body', inner);

  // ── Thú: đầu to, thân nhỏ, khăn quàng ──
  const HEAD = 'M60 13c23 0 38 14 38 33S83 79 60 79 22 65 22 46s15-33 38-33z';
  function pet(o) {
    const c = o.c, b = o.b || W, a = o.arm || c;
    return (o.tail ? G('lv-tail', o.tail) : '') + G('lv-legs', E(47, 107, 10, 6, o.foot || c) + E(73, 107, 10, 6, o.foot || c)) + body(
      S('M44 70q-7 20-3 36h38q4-16-3-36z', c) + E(60, 93, 11, 13, b, 0) + (o.torso || '') + tube('M43 82q-9 5-7 14', a)
      + (o.up ? piv('lv-wave', 78, 86, tube('M78 86q24 4 27-19', a)) : tube('M77 82q9 5 7 14', a))
      + G('lv-head', (o.ears || '') + S(o.head || HEAD, c) + (o.mark || '') + o.face)
      + (o.scarf ? S('M41 75q19 9 38 0l2 7q-21 9-42 0z', o.scarf, 2.6) + S('M72 82l9 1 2 14-8 1z', o.scarf, 2.6) : ''));
  }
  const nose = (y, c) => S(`M55 ${y}h10q-1 6-5 6t-5-6z`, c || K, 2);
  const whisk = (y) => L(`M31 ${y}l-13-3M31 ${y + 6}l-13 2M89 ${y}l13-3M89 ${y + 6}l13 2`, K, 2);
  const muzzle = (y, c) => F(`M60 ${y - 8}q16-1 17 8t-17 10-17-10 17-8z`, c);

  const A = {};
  // ── Hộp Phần cứng ──
  A.mouse = G('lv-tail', L('M60 20q-2-14 12-13t18-3', C.do, 4)) + legs(50, 70, 86, C.do) + armL(33, 62) + waveR(87, 62)
    + body(S('M60 17c21 0 28 15 28 36v13c0 17-11 24-28 24s-28-7-28-24V53c0-21 7-36 28-36z', '#eef3f5') + F('M60 18.5C43 19 34 30 33.5 47L60 44z', C.lam) + L('M33 47q27-7 54 0M60 18v26', K, 3) + R(55.5, 23, 9, 15, 4.5, C.vang, 2.6) + eyes(60, 60, 10) + grin(60, 73, 8));
  A.keyboard = legs(46, 74, 88, C.cham) + arm(13, 62, 2, 54, 5, 42, -20) + waveR(107, 62)
    + body(R(12, 34, 96, 54, 8, C.ngoc) + F('M14 80h92v3q0 4-5 4H19q-5 0-5-4z', '#237a70') + [20, 33.5, 47, 60.5, 74, 87.5].map((x, i) => R(x, 41, 10.5, 9, 2.5, i === 5 ? C.do : W, 2.2)).join('') + eyes(60, 65, 12, .95) + R(41, 77, 38, 7, 3, W, 2.2) + L('M18 60h14M18 68h10M88 60h14M92 68h10', W, 4));
  A.printer = legs(44, 76, 86, C.tim) + armL(20, 58) + armR(100, 58)
    + body(S('M37 10h46v30H37z', W) + L('M45 19h30M45 27h20', C.xam, 3.4) + R(18, 33, 84, 52, 10, C.cam) + F('M20 73h80v3q0 7-8 7H28q-8 0-8-7z', '#c96a12') + eyes(60, 49, 12) + R(33, 64, 54, 9, 4, K, 0) + G('lv-paper', S('M40 69h40v22q-5 4-10 0t-10 0-10 0-10 0z', W, 2.6) + L('M47 77h26M47 84h16', C.lam, 2.6)) + E(91, 43, 3, 3, C.la, 2));
  A.disk = legs(46, 74, 88, C.do) + armL(26, 62) + waveR(94, 60)
    + body(S('M25 18h60l10 10v62H25z', C.cham) + F('M86 20l8 9v60H86z', '#263b6b') + R(42, 18, 34, 22, 1, C.xam) + F('M62 22h8v14h-8z', C.than) + R(34, 48, 52, 42, 3, W) + eyes(60, 63, 11) + smile(60, 77, 8) + cheek(60, 76, 18));
  A.battery = legs(48, 72, 92, C.than) + arm(34, 58, 14, 62, 17, 42, -10) + arm(86, 58, 106, 62, 103, 42, 20)
    + body(R(49, 10, 22, 12, 3, C.xam) + R(33, 20, 54, 74, 9, C.la) + F('M34.5 37v-9q0-6.500 7-6.500h37q7 0 7 6.500v9z', C.vang) + L('M33 38h54', K, 3) + eyes(60, 54, 11) + grin(60, 66, 8) + S('M63 78l-9 8h6l-2 6 9-9h-6z', C.vang, 1.8));
  A.monitor = G('lv-legs', S('M53 80h14l3 22H50z', C.xam) + S('M34 112q0-11 26-11t26 11z', C.lam)) + armL(13, 54) + waveR(107, 54)
    + body(R(12, 16, 96, 66, 9, C.than) + R(20, 24, 80, 50, 4, '#9fdcf0', 2.6) + F('M21.5 62q18-10 38-3t39-5v15q0 3-3 3h-71q-3 0-3-3z', '#6cc07a') + eyes(60, 43, 13, 1.1) + grin(60, 57, 9) + E(85, 34, 5, 5, C.vang, 0));
  A.chip = legs(48, 72, 88, C.cam) + armL(28, 60) + arm(92, 60, 106, 56, 99, 38, 10, 'lv-wave')
    + body(L('M42 20v8M54 20v8M66 20v8M78 20v8M42 88v8M54 88v8M66 88v8M78 88v8M22 38h8M22 50h8M22 62h8M22 74h8M90 38h8M90 50h8M90 62h8M90 74h8', C.vang, 5) + R(28, 26, 64, 64, 7, '#2c6e5d') + R(37, 35, 46, 46, 4, C.than, 2.6) + eyes(60, 54, 11, 1.05) + smirk(59, 70, 8) + E(35, 33, 2.4, 2.4, W, 0));
  A.robot = G('lv-tail', L('M60 16V7', K, 3.4) + E(60, 6, 4.6, 4.6, C.do, 2.6)) + legs(50, 70, 92, C.than) + arm(38, 70, 22, 72, 26, 88, 180) + arm(82, 70, 102, 68, 98, 46, 10, 'lv-wave')
    + body(R(38, 60, 44, 34, 6, C.vang) + E(60, 77, 10, 10, W, 2.6) + L('M60 77l5-6', C.do, 3) + R(25, 34, 8, 14, 3, C.do, 2.6) + R(87, 34, 8, 14, 3, C.do, 2.6) + R(32, 16, 56, 46, 10, C.lam) + R(38, 24, 44, 22, 8, W, 2.6) + eyes(60, 35, 10, .9) + L('M47 53h26M53 50v6M60 50v6M67 50v6', K, 2.6));
  A.alien = G('lv-tail', L('M44 26q-4-12-13-12M76 26q4-12 13-12', K, 4) + E(30, 14, 5, 5, C.vang, 2.6) + E(90, 14, 5, 5, C.vang, 2.6)) + G('lv-legs', L('M40 84l-9 22M52 88l-4 18M68 88l4 18M80 84l9 22', K, 4.6) + shoe(31, C.cam, -1) + shoe(49, C.cam, -1) + shoe(71, C.cam, 1) + shoe(89, C.cam, 1)) + armL(24, 62) + waveR(96, 62)
    + body(S('M60 22c24 0 38 18 38 40 0 18-12 28-38 28S22 80 22 62c0-22 14-40 38-40z', C.tim) + F('M25 72q10 16.500 35 16.500T95 72q-12 8-35 8t-35-8z', '#5c3f82') + eye(40, 50, .95) + eye(60, 43, 1.25) + eye(80, 50, .95) + S('M42 64q18 6 36 0-3 13-18 13T42 64z', '#7c1f2a', 2.6) + F('M47 66l3 5 4-4zM60 67.500l3 5 4-5zM71 66.500l2 5 3-6z', '#fff'));

  // ── Hộp Internet ──
  A.mail = legs(46, 74, 86, C.cham) + armL(16, 58) + waveR(104, 58)
    + body(R(15, 32, 90, 55, 5, W) + F('M16.5 75h87v6q0 4.500-5 4.500h-77q-5 0-5-4.500z', '#e4dcc6') + S('M17 34l43 19 43-19z', C.do) + eyes(60, 63, 13, .95) + smile(60, 76, 7) + S('M34 20q26-12 52 0l-3 10H37z', C.cham) + S('M33 29q27-6 54 0l4 5q-31-7-62 0z', '#263b6b', 2.6) + S(star(60, 21, 5.5), C.vang, 1.8));
  A.link = G('lv-legs', L('M41 78v28M79 78v28', K, 4.6) + shoe(41, C.lam, -1) + shoe(79, C.cam, 1))
    + body([[14, C.lam], [52, C.cam]].map(([x, c]) => `<rect x="${x}" y="32" width="54" height="44" rx="22" fill="${W}" stroke="${K}" stroke-width="18"/><rect x="${x}" y="32" width="54" height="44" rx="22" fill="none" stroke="${c}" stroke-width="12"/>`).join('') + L('M60 35q8 8 8 19', K, 18) + L('M55 33q13 8 13 24', C.lam, 12) + eye(34, 54, 1) + eye(86, 54, 1));
  A.cloud = G('lv-tail', [[38, 92], [60, 97], [82, 92]].map(([x, y]) => S(`M${x} ${y}q6 8 0 12-6-4 0-12z`, '#5db4e6', 2.2)).join('')) + armL(15, 62) + waveR(105, 62)
    + body(S('M30 86c-13 0-20-8-20-18s8-17 17-17c0-13 9-22 21-22 8 0 14 3 18 9 3-3 7-4 11-4 10 0 17 7 17 17 10 1 16 8 16 17 0 11-8 18-19 18z', W) + F('M12.500 73q4 11.500 17.500 11.500h61q14 0 17-11-6 5-15 4H32q-13 1-19.500-4.500z', '#c7dfee') + eyes(60, 58, 13, 1.1) + grin(60, 71, 7.5) + cheek(60, 69, 22));
  A.phone = legs(50, 70, 92, C.do) + arm(34, 58, 18, 62, 22, 76, 180) + waveR(86, 56)
    + body(R(34, 8, 52, 86, 9, C.than) + R(40, 18, 40, 62, 2, '#a9e0c2', 2.6) + F('M41.5 66q18-8 37 0v12.500h-37z', C.la) + eyes(60, 42, 10) + grin(60, 55, 7) + E(60, 87, 3.4, 3.4, W, 0) + L('M55 13h10', C.xam, 2.6)) + G('lv-sig', L('M94 22q6-8 0-16M102 26q11-12 0-25', C.lam, 3));
  A.satellite = G('lv-tail', L('M60 24V12', K, 3.4) + S('M42 12q18 12 36 0-4-9-18-9t-18 9z', W, 2.8))
    + body(L('M36 56h48', K, 6) + [3, 85].map((x) => R(x, 38, 32, 34, 2, C.lam) + L(`M${x + 16} 38v34M${x} 49.5h32M${x} 60.5h32`, W, 2)).join('') + S('M42 24h36v62q-18 8-36 0z', C.vang) + F('M43.5 74h33v11q-16 7-33 0z', '#d2951d') + eyes(60, 44, 9) + grin(60, 57, 7) + E(60, 78, 4.600, 4.600, C.do, 2.4)) + G('lv-sig', L('M50 99q10 6 20 0M44 106q16 10 32 0', C.lam, 3.4));
  A.compass = legs(48, 72, 88, C.nau) + hipL(21, 60) + waveR(99, 58)
    + body(R(54, 4, 12, 12, 4, C.vang) + E(60, 52, 39, 39, C.vang) + E(60, 52, 30, 30, W, 2.8) + L('M60 25v4M33 52h4M83 52h4', K, 3) + eyes(60, 45, 13, .9) + G('lv-needle', S('M60 40l6 14H54z', C.do, 2.2) + S('M60 66l6-12H54z', C.lam, 2.2)) + smile(60, 72, 6));
  A.rocket = G('lv-fire', S('M47 88q-3 16 13 26 16-10 13-26z', C.cam) + F('M53 89q-1 9 7 16 8-7 7-16z', C.vang)) + arm(40, 62, 22, 60, 19, 76, 180) + arm(80, 60, 98, 52, 98, 34, 10, 'lv-wave')
    + body(S('M39 60L25 80v13l17-7zM81 60l14 20v13l-17-7z', C.do) + S('M60 2c19 15 24 36 21 60l-5 28H44l-5-28c-3-24 2-45 21-60z', W) + F('M60 4c9 7 15 16 18 27H42C45 20 51 11 60 4z', C.do) + L('M41.5 31h37', K, 3) + F('M43 79h34l-2 9.500H45z', C.lam) + eyes(60, 47, 10) + grin(60, 60, 8));
  A.owl = G('lv-legs', L('M48 100v8M42 110l6-4 6 4M72 100v8M66 110l6-4 6 4', C.cam, 4))
    + body(S('M28 36L27 10l18 13zM92 36l1-26-18 13z', C.nau) + S('M60 16c24 0 34 16 34 42S84 104 60 104 26 84 26 58s10-42 34-42z', C.nau) + F('M60 66c14 0 19 10 18 20-1 11-8 16-18 16s-17-5-18-16c-1-10 4-20 18-20z', C.be) + L('M49 80q3 4 6 0M65 80q3 4 6 0M57 89q3 4 6 0', C.nau, 2.6) + S('M27 56q-8 20 5 34 8-14 4-32zM93 56q8 20-5 34-8-14-4-32z', '#7d4c27') + E(45, 45, 16, 16, W) + E(75, 45, 16, 16, W) + eye(46, 45, 1.05, 1) + eye(74, 45, 1.05, -1) + S('M55 54h10l-5 11z', C.cam, 2.6) + S('M60 4l32 12-32 11-32-11z', K, 2) + L('M86 18v12', C.vang, 3) + E(86, 32, 3, 4, C.vang, 0));
  A.ufo = G('lv-beam', F('M42 78h36l16 34H26z', '#f6dd78')) + body(S('M36 52V40q0-26 24-26t24 26v12z', '#bfe8f2') + S('M60 22q14 0 14 14 0 10-6 16H52q-6-6-6-16 0-14 14-14z', C.la, 2.6) + eyes(60, 36, 6.5, .75) + L('M56 47q4 3 8 0', K, 2.2) + E(60, 62, 52, 19, C.xam) + F('M11 66q10 13.500 49 13.500T109 66q-10 9-49 9t-49-9z', '#93a5b1') + S('M34 50q26-8 52 0l-4 7q-22-6-44 0z', C.do, 2.6) + [22, 41, 60, 79, 98].map((x, i) => E(x, i === 2 ? 69 : i % 4 ? 67.5 : 62, 4, 4, i % 2 ? C.vang : W, 2.2)).join(''));

  // ── Hộp An toàn ──
  A.lock = legs(46, 74, 88, C.cham) + armL(25, 64) + waveR(95, 62)
    + body(G('lv-shackle', tube('M40 50V30q0-20 20-20t20 20v20', C.xam, 8)) + R(24, 42, 72, 50, 9, C.vang) + F('M25.5 80h69v2q0 8.500-8 8.500h-53q-8 0-8-8.500z', '#d2951d') + eyes(60, 59, 13) + E(60, 74, 4.4, 4.4, K, 0) + F('M58 75h4l2 9h-8z', K));
  A.key = G('lv-legs', L('M55 92l-7 14M65 92l9 14', K, 4.6) + shoe(48, C.do, -1) + shoe(74, C.do, 1)) + armL(32, 46) + waveR(88, 44)
    + body(S('M54 62h12v11h15v8h-7v5h-8v9H54z', C.vang) + E(60, 38, 29, 29, C.vang) + F('M33 46q8 19.500 27 19.500T87 46q-9 12-27 12t-27-12z', '#d2951d') + E(60, 16, 4.600, 4.600, W, 2.6) + eyes(60, 37, 11) + grin(60, 49, 7));
  A.shield = legs(48, 72, 92, C.vang) + armL(22, 54) + arm(98, 54, 114, 50, 108, 32, 10, 'lv-wave')
    + body(S('M60 8q16 10 38 11 3 52-38 78Q19 71 22 19q22-1 38-11z', W) + S('M60 18q12 7 29 8 1 40-29 60Q30 66 31 26q17-1 29-8z', C.lam, 2.6) + F('M60 19.5q12 6 27.5 7.500 1 38-27.500 57z', '#25659b') + brow(60, 34, 11, 2) + eyes(60, 46, 11) + smirk(60, 63, 8));
  A.bug = G('lv-tail', E(21, 92, 14, 14, '#6fb54a')) + E(38, 88, 16, 17, '#8fca5c') + E(56, 84, 16, 18, '#6fb54a') + G('lv-legs', L('M24 104v3M42 102v5M60 100v7', K, 4) + shoe(24, C.do, -1) + shoe(42, C.do, 1) + shoe(62, C.do, 1))
    + body(G('', L('M68 28q-2-14-10-17M88 28q4-14 12-14', K, 3.4) + E(57, 11, 4, 4, C.vang, 2.4) + E(101, 12, 4, 4, C.vang, 2.4)) + E(78, 50, 28, 28, '#8fca5c') + F('M52.5 59q8 17.500 25.500 17.500T103.500 59q-10 10-25.500 10t-25.500-10z', '#6fa83f') + eyes(78, 45, 11, 1, -1) + grin(77, 58, 8) + cheek(78, 58, 20)) + arm(96, 72, 110, 74, 108, 90, 170);
  A.detective = legs(50, 70, 86, C.nau) + armL(30, 60)
    + body(tube('M82 74l17 20', C.nau, 7) + E(60, 56, 32, 32, C.vang) + E(60, 56, 24, 24, '#d9f1f6', 2.6) + F('M41 48q5-9 14-12l-9 25q-5-4-5-13z', '#fff') + eyes(60, 55, 10) + smirk(60, 70, 7) + S('M33 30q2-22 27-22t27 22z', C.nau) + L('M43 28q4-13 17-19M77 28q-4-13-17-19', '#7d4c27', 2.6) + S('M22 33q38-12 76 0-38 7-76 0z', '#7d4c27') + E(60, 8, 3.4, 3.4, C.do, 2.2));
  A.virus = G('lv-legs', L('M50 86v20M70 86v20', K, 4.6) + shoe(50, C.than, -1) + shoe(70, C.than, 1)) + G('', L('M82 108q6 2 10-3', K, 3) + E(102, 103, 9.500, 9.500, C.than) + F('M96 100q2-5 6-5', W))
    + body(piv('lv-spin', 60, 54, Array.from({ length: 9 }, (_, i) => G('', L('M60 24v-9', K, 6) + E(60, 12, 5, 5, C.do, 2.6), `rotate(${i * 40} 60 54)`)).join('')) + E(60, 54, 32, 32, '#d8574a') + F('M31 64q9 20.500 29 20.500T89 64q-12 13-29 13T31 64z', '#a93a30') + E(43, 36, 4, 3, '#a93a30', 0) + brow(60, 40, 12, 3) + eyes(60, 52, 11) + L('M50 71q10-8 20 0', K, 2.8));
  A.fire = G('lv-fire', S('M34 44q-8-16 4-28 2 8 8 8 0-14 14-22 2 12 10 14 4-4 4-8 14 12 10 36z', C.cam) + F('M46 44q-4-10 4-16 4 4 8-8 8 6 8 14 4-1 5-4 6 8 1 14z', C.vang)) + legs(44, 76, 90, C.than) + armL(22, 64) + waveR(98, 62)
    + body(R(20, 40, 80, 52, 4, '#c8523c') + L('M21 53h78M21 79h78M46 41v12M74 41v12M34 79v12M60 79v12M86 79v12M28 53v13M92 53v13M21 66h12M87 66h12', '#8d3325', 2.6) + F('M35 54.500h50v23H35z', '#c8523c') + brow(60, 49, 12, 2.5) + eyes(60, 61, 12) + grin(60, 74, 7));
  A.dragon = G('lv-tail', tube('M82 98Q112 100 108 78T96 60', C.la, 10) + S('M90 60l-6-14 13 6 8-8 2 18z', C.cam, 2.6)) + G('lv-legs', E(44, 106, 12, 7, C.la) + E(76, 106, 12, 7, C.la))
    + body(S('M42 66q-8 24-2 40h40q6-16-2-40z', C.la) + S('M50 72h20q4 18 0 34H50q-4-16 0-34z', C.vang, 2.4) + L('M49 84h22M48 95h24', '#c98a1a', 2.6) + tube('M42 80q-12 4-8 16', C.la) + piv('lv-wave', 78, 86, tube('M78 86q20 4 24-14', C.la))
      + G('lv-head', S('M42 24Q28 18 32 4q8 8 18 12zM78 24q14-6 10-20-8 8-18 12z', C.vang, 2.6) + S('M28 44q-14-2-16-14 8 4 16 0zM92 44q14-2 16-14-8 4-16 0z', C.cam, 2.6) + S('M60 14c22 0 34 12 34 26 0 8-4 12-2 20 1 12-14 18-32 18S27 72 28 60c2-8-2-12-2-20 0-14 12-26 34-26z', C.la) + F('M60 54q24-2 30 8c0 10-14 14.500-30 14.500S30 72 30 62q6-10 30-8z', '#8fca5c') + eyes(60, 40, 13, 1.1) + E(52, 58, 2.4, 2, K, 0) + E(68, 58, 2.4, 2, K, 0) + L('M42 65q18 9 36 0', K, 2.8) + F('M47 67.500l2 6 4-4zM73 67.500l-2 6-4-4z', '#fff') + L('M32 58q-14 0-20 10M88 58q14 0 20 10', C.vang, 3.4) + S('M52 16l8-12 8 12z', C.do, 2.6)));
  A.ghost = body(S('M60 30c24 0 34 10 34 34v38q-5 10-11 2-6-8-11.500 0t-11.500 0-11.500 0-11.500 0-11 0-11-2V64c0-24 10-34 34-34z', W) + F('M84 28q8 12 8.500 28v45q-4 6-8 1 2-40-.5-74z', '#d5dfe6') + S('M24 62C18 24 36 4 60 4s42 20 36 58q-5-7-10-8 0-28-26-28T34 54q-5 1-10 8z', C.tim) + S('M34 54q0-28 26-28t26 28q-6 8-26 8t-26-8z', K, 2) + eyes(60, 46, 11) + L('M52 57q8 4 16 0', W, 2.4) + L('M48 66l-2 15M72 66l2 15', C.tim, 3.4)) + arm(27, 76, 10, 78, 11, 64, -20) + waveR(93, 74);

  // ── Hộp Thú cưng ──
  A.cat = pet({ c: C.cam, scarf: C.lam, up: 1, tail: tube('M80 102q24 0 20-22t8-20', C.cam), ears: S('M27 40L26 6l24 14zM93 40L94 6 70 20z', C.cam) + F('M31 30l-1-16 12 8zM89 30l1-16-12 8z', C.hong), mark: L('M60 16v11M50 17l2 9M70 17l-2 9', '#b95f10', 4) + muzzle(59, W), face: eyes(60, 43, 14, 1.15) + nose(52, C.do) + L('M60 58q-1 7-9 6M60 58q1 7 9 6', K, 2.6) + whisk(54) });
  A.dog = pet({ c: C.be, scarf: C.do, tail: tube('M80 100q16-2 18-18', C.be), mark: F('M60 14.500c21 0 36 13 36.500 31 0 9-4 16-10 22-13-4-20-18-18-32 1-9-3-16-8.500-21z', '#c98a52') + muzzle(60, W), face: eyes(60, 42, 14, 1.15) + G('lv-tongue', S('M55 64h10v8q-5 5-10 0z', '#f0727c', 2.4)) + L('M46 61q7 6 14 2 7 4 14-2', K, 2.6) + S('M52 50h16q-2 9-8 9t-8-9z', K, 2) + S('M30 20Q12 20 12 42t12 18q12-4 12-28zM90 20q18 0 18 22T96 60q-12-4-12-28z', '#8a5a34') });
  A.frog = pet({ c: '#6fb54a', b: '#d9ecb0', scarf: C.vang, up: 1, head: 'M60 24c26 0 42 12 42 28S84 80 60 80 18 68 18 52s16-28 42-28z', ears: E(38, 24, 15, 15, '#6fb54a') + E(82, 24, 15, 15, '#6fb54a'), face: eye(38, 23, 1.2, 1) + eye(82, 23, 1.2, 1) + S('M30 53q30 9 60 0-4 21-30 21T30 53z', '#7c1f2a', 2.8) + F('M46 70q14-9 28 0-14 6-28 0z', '#f0727c') + E(55, 44, 1.8, 1.8, K, 0) + E(65, 44, 1.8, 1.8, K, 0) });
  A.penguin = G('lv-legs', S('M36 112q2-9 12-9t10 9zM62 112q0-9 10-9t12 9z', C.cam, 2.8)) + piv('lv-wave', 90, 56, S('M88 62q22 0 22-22-14 0-24 10z', C.cham)) + S('M30 58q-16 12-12 30 10-4 16-14z', C.cham)
    + body(S('M60 8c24 0 34 18 34 46 0 34-8 52-34 52S26 88 26 54C26 26 36 8 60 8z', C.cham) + F('M60 36c6-12 25-10 25 8 0 8-3 12-2 22 1 24-5 38.500-23 38.500S36 90 37 66c1-10-2-14-2-22 0-18 19-20 25-8z', W) + eyes(60, 41, 12, 1.05) + S('M50 53q10-5 20 0-4 9-10 9t-10-9z', C.cam, 2.6) + cheek(60, 58, 19) + S('M29 67q31 12 62 0l2 9q-33 12-66 0z', C.do, 2.8) + S('M72 78l11-3 4 18-10 2z', C.do, 2.8));
  A.fox = pet({ c: '#e8692c', scarf: C.ngoc, up: 1, tail: S('M78 102c26 8 40-8 34-36-6 4-8 2-12 6-12 8-18 18-22 30z', '#e8692c') + F('M110.500 70c3 8 2 15-1 21-4-4-9-4-14-3 4-9 9-12 15-18z', W), ears: S('M25 42L20 4l28 16zM95 42l5-38-28 16z', '#e8692c') + F('M28 25L25 12l11 7zM92 25l3-13-11 7z', K), head: 'M60 15c24 0 38 10 42 32-12 10-24 32-42 33C42 79 30 57 18 47c4-22 18-32 42-32z', mark: F('M21 47c15-3 27 4 35 17l4 14.500C43 77 32 57 21 47zM99 47c-15-3-27 4-35 17l-4 14.500C77 77 88 57 99 47z', W), face: eyes(60, 42, 14, 1.05) + E(60, 76, 5.5, 4.6, K, 0) + L('M50 63q10 6 20 0', K, 2.6) });
  A.panda = pet({ c: W, arm: K, foot: K, scarf: C.la, ears: E(30, 20, 12, 12, K) + E(90, 20, 12, 12, K), torso: F('M44 71q-4 7-4.500 14 20 9 41 0-.5-7-4.500-14z', K), mark: G('', E(0, 0, 11, 14, K, 0), 'translate(44 45) rotate(24)') + G('', E(0, 0, 11, 14, K, 0), 'translate(76 45) rotate(-24)'), face: eye(46, 43, .95) + eye(74, 43, .95) + nose(55) + L('M60 61q-1 5-7 5M60 61q1 5 7 5', K, 2.6) }) + tube('M30 104l14-32', '#8fca5c', 4) + S('M44 72q10-8 14-4-4 8-14 4z', C.la, 2);
  A.tiger = pet({ c: '#f39a2c', up: 1, tail: tube('M80 102q24 2 22-16t8-18', '#f39a2c') + L('M98 94l8 4M101 80l8 2', K, 4), ears: E(32, 20, 12, 12, '#f39a2c') + E(88, 20, 12, 12, '#f39a2c') + E(32, 20, 5, 5, W, 0) + E(88, 20, 5, 5, W, 0), mark: F('M54 14h12l-6 15zM42 18l8-3 3 12zM78 18l-8-3-3 12zM23 40l15 4-14 5zM97 40l-15 4 14 5zM26 58l13-2-9 9zM94 58l-13-2 9 9z', K) + muzzle(60, W), face: eyes(60, 43, 14, 1.1) + nose(52, C.do) + S('M47 61q13 5 26 0-3 13-13 13T47 61z', '#7c1f2a', 2.6) + F('M50 62.500l2 6 4-5zM70 62.500l-2 6-4-5z', '#fff'), torso: F('M42.500 85l10 3-10 4zM77.500 85l-10 3 10 4z', K) });
  A.unicorn = pet({ c: W, b: '#f1ece0', up: 1, foot: C.tim, tail: S('M78 94q28-8 28 18-8-5-12 1-2-13-16-9z', C.hong), ears: S('M30 32q-8-16 1-25 11 5 13 18zM90 32q8-16-1-25-11 5-13 18z', W) + S('M34 20Q12 24 12 50q-2 18-8 26 14 0 20-12 8-4 8-18z', C.hong), mark: S('M53 20L60-6l7 26z', C.vang, 2.6) + L('M56 9l8 3M55 14l11 3', K, 1.8) + S('M60 14Q40 8 28 28q10-2 16 2 8-4 16-16zM60 14q16-4 26 8-12-1-16 6-6-4-10-14z', C.hong, 2.6) + F('M60 54q22-1 27 9-7 14.500-27 14.500T33 63q5-10 27-9z', '#f6cdb8'), face: eyes(60, 43, 14, 1.1) + E(52, 61, 2.2, 2.6, K, 0) + E(68, 61, 2.2, 2.6, K, 0) + smile(60, 67, 6) });
  A.dragonpet = piv('lv-wingL', 40, 78, S('M42 80Q12 76 8 50q10 5 14 1 4 6 10 4 4 8 12 9z', C.tim)) + piv('lv-wingR', 80, 78, S('M78 80q30-4 34-30-10 5-14 1-4 6-10 4-4 8-12 9z', C.tim)) + pet({ c: C.ngoc, b: C.vang, tail: tube('M78 104q24 2 28-10', C.ngoc) + S('M98 96l12-14 4 17z', C.vang, 2.6), ears: S('M34 26Q24 16 30 2q12 4 18 16zM86 26q10-10 4-24-12 4-18 16z', C.vang), mark: S('M51 16l9-13 9 13z', C.do, 2.6) + F('M60 56q22-2 29 6-7 15.500-29 15.500T31 62q7-8 29-6z', '#8ed2c2'), face: eyes(60, 42, 14, 1.2) + E(54, 60, 2, 2, K, 0) + E(66, 60, 2, 2, K, 0) + L('M46 66q14 8 28 0', K, 2.6) + F('M69 68.500l-2 6-4-4z', '#fff') });

  // ── Bạn đấu: chỉ có trong trận, không nằm trong hộp ──
  A.bear = pet({ c: C.nau, b: C.be, scarf: C.do, up: 1, ears: E(30, 22, 13, 13, C.nau) + E(90, 22, 13, 13, C.nau) + E(30, 22, 6, 6, C.be, 0) + E(90, 22, 6, 6, C.be, 0), mark: muzzle(59, C.be), face: eyes(60, 41, 14, 1.05) + nose(52) + smile(60, 62, 6) });
  A.rabbit = pet({ c: '#e9e3da', scarf: C.hong, up: 1, ears: G('lv-tail', S('M42 26Q26 0 35-6t21 28zM78 26Q94 0 85-6T64 22z', '#e9e3da') + F('M44 17Q34 3 37-1q6 4 11 17zM76 17Q86 3 83-1q-6 4-11 17z', C.hong)), mark: muzzle(60, W), face: eyes(60, 42, 14, 1.1) + nose(53, C.do) + S('M55 63h10v8H55zM60 63v8', '#fff', 2) });
  A.squirrel = pet({ c: '#c96f34', b: C.be, scarf: C.la, tail: S('M76 106c38 6 42-34 28-58-4-8-17-8-19 2 10 2 11 14 3 21-10 8-16 20-12 35z', '#a8521f'), ears: S('M30 30L28 6l18 14zM90 30l2-24-18 14z', '#c96f34'), mark: muzzle(59, C.be), face: eyes(60, 42, 14, 1.15) + nose(52) + S('M55 62h10v7H55zM60 62v7', '#fff', 2) });
  A.turtle = G('lv-legs', E(34, 106, 12, 6, '#8fca5c') + E(86, 106, 12, 6, '#8fca5c')) + body(S('M14 98q0-40 46-40t46 40z', C.nau) + L('M38 64l8 18-8 16M82 64l-8 18 8 16M20 80h26M74 80h26', '#70431f', 3) + S('M10 95h100v8H10z', C.be, 2.8) + G('lv-head', S('M60 14c20 0 30 12 30 29S80 74 60 74 30 60 30 43s10-29 30-29z', '#8fca5c') + eyes(60, 40, 12, 1.1) + grin(60, 55, 8.500) + cheek(60, 54, 21, '#e88f6a') + S('M33 26Q36 4 60 4t27 22q-27-8-54 0z', C.do, 2.8) + S('M28 28q32-10 70-2l-2 5q-34-8-68 2z', '#a92f1f', 2.6)));
  A.fish = G('lv-tail', S('M28 60L4 36q4 24 0 48z', C.cam)) + body(S('M50 30q12-20 30-18-6 8-4 18z', C.cam) + S('M22 60q16-34 48-34 36 0 44 34-8 34-44 34-32 0-48-34z', C.lam) + F('M27 67q15 25.500 43 25.500T112 67q-14 13-42 13T27 67z', '#25659b') + L('M44 50q6 10 0 20M54 48q6 12 0 24', W, 3) + eye(88, 52, 1.25) + L('M94 72q9 2 14-6', K, 2.8) + S('M64 68q-12 14 2 20 12-6 10-20z', C.cam, 2.6)) + G('lv-sig', E(113, 32, 4, 4, W, 2.2) + E(105, 19, 3, 3, W, 2));
  A.octopus = G('lv-legs', ['M34 78q-24 6-22 28', 'M44 82q-12 10-12 26', 'M56 84q-2 14-4 24', 'M66 84q4 14 4 24', 'M76 82q14 8 14 26', 'M86 78q24 4 22 26'].map((d) => tube(d, '#c65a8c', 8)).join('')) + body(S('M60 8c26 0 40 18 40 42 0 22-14 38-40 38S20 72 20 50C20 26 34 8 60 8z', '#c65a8c') + F('M25 64q10 22.500 35 22.500T95 64Q82 77 60 77T25 64z', '#9c3f6c') + E(40, 28, 5, 4, '#e79abc', 0) + E(52, 20, 3, 2.4, '#e79abc', 0) + eyes(60, 48, 14, 1.2) + grin(60, 64, 8));
  A.elephant = pet({ c: '#9db2bf', b: '#c9d6de', scarf: C.vang, up: 1, ears: S('M30 22Q2 14 4 44t30 22zM90 22q28-8 26 22T86 66z', '#9db2bf') + F('M26 30q-14-2-14 14t14 14zM94 30q14-2 14 14T94 58z', C.hong), face: eyes(60, 40, 15, 1.05) + G('lv-trunk', tube('M60 52q-3 22 9 25t14-8', '#9db2bf', 11) + F('M52 44h16v8H52z', '#9db2bf') + L('M55 60h9M57 69l8-3', '#7c93a1', 2.4)) });

  global.EduArenaLvArt = { ART: A, KIT: { K, W, C, S, F, L, E, R, G, piv, star, eye, eyes, sleepy, smile, grin, smirk, oh, brow, cheek, hand, arm, armL, armR, waveR, hipL, shoe, legs, tube, body, pet, nose, whisk, muzzle } };
})(typeof window !== 'undefined' ? window : globalThis);
