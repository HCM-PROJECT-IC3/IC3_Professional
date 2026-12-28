/* ============================================================
   js/bai-hoc/tranh-bai.js — tranh nhỏ tự vẽ cho từng chủ đề bài học ở trang chủ (kiểu giấy cắt dán: mảng phẳng, viền mực,
   nét hơi lệch như vẽ tay). Không gradient, không bóng, đứng yên. 0 ảnh tải thêm.
     EduTranhBai.svg(loai) → chuỗi <svg> · EduTranhBai.CO = các loại có tranh (chọn loại: EduBaiHoc.hinhOf(tên bài))
   ============================================================ */
(function (global) {
  'use strict';
  const M = '#2b3140'; // mực viền
  const G = { giay: '#fffaf0', xanh: '#4f97cf', xanhn: '#bcdcf2', la: '#5fa873', lan: '#cfe6cc', cam: '#ee9a4d', camn: '#fbdcb8', do: '#d9614f', vang: '#f3c94f', tim: '#8f7bbd', xam: '#c9ced6', nau: '#a8764f' };
  const m = (d, f, w) => `<path d="${d}" fill="${f}" stroke="${M}" stroke-width="${w || 2.2}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const n = (d, c, w) => `<path d="${d}" fill="none" stroke="${c || M}" stroke-width="${w || 2.2}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const o = (x, y, r, f, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${M}" stroke-width="${w || 2.2}"/>`;
  const xoay = (g, a, x, y) => `<g transform="rotate(${a} ${x} ${y})">${g}</g>`;
  const mat = (x, y) => n(`M${x - 4.5} ${y}v1.500M${x + 4.5} ${y}v1.500`, M, 2.8) + n(`M${x - 4} ${y + 5}q4 3.500 8 0`, M, 1.8);
  // Đồ dùng lại
  const but = (x, y, a, c) => `<g transform="translate(${x} ${y}) rotate(${a})">${m('M0 0L6-2.500 40-3 41 5 6 5.500z', c || G.vang)}${m('M0 0L6-2.500 6 5.500z', G.camn)}${m('M35-2.900L40-3 41 5 35.500 5.100z', G.do)}</g>`;
  const manhinh = (x, y, w, h, trong) => m(`M${x} ${y + 3}Q${x} ${y} ${x + 3} ${y}L${x + w - 2} ${y - 1.5}Q${x + w} ${y - 1} ${x + w} ${y + 2}L${x + w + 1} ${y + h}H${x - 1}z`, '#39465a') + m(`M${x + 5} ${y + 5}L${x + w - 5} ${y + 4}V${y + h - 6}H${x + 5}z`, trong || G.giay, 1.6)
    + m(`M${x + w / 2 - 6} ${y + h}h12l2 9h-16z`, G.xam) + m(`M${x + w / 2 - 17} ${y + h + 9}h35l1 4h-37z`, G.xam);
  const to = (x, y, w, h, f) => m(`M${x} ${y + 1}L${x + w - 10} ${y}L${x + w} ${y + 10}L${x + w + 1} ${y + h}L${x - 1} ${y + h - 1}z`, f || G.giay) + m(`M${x + w - 10} ${y}l.5 9.500 9.500 .5z`, G.camn, 1.8);
  const dong = (x, y, w, c) => n(`M${x} ${y}q${w / 2}-1.500 ${w} 0`, c || '#8b94a3', 2.6);

  const TRANH = {
    may: [G.xanhn, () => manhinh(30, 22, 72, 54, G.lan) + n('M42 40l9 7-9 7M56 55h13') + m('M112 34l20-1 1 56-21 .5z', G.xam) + n('M117 42h11M117 49h11') + o(122.500, 78, 3.2, G.la, 1.8) + m('M26 97l80-1 5 9-90 1z', G.giay) + n('M34 101h60', M, 1.6) + m('M120 98q7-4 11 2 2 7-5 8-8 0-6-10z', G.cam)],
    tep: [G.camn, () => m('M22 36l3-7 26-1 6 8 68-1 2 62-104 1z', G.vang) + xoay(to(48, 18, 34, 44), -7, 60, 40) + xoay(to(78, 16, 34, 46, G.xanhn), 6, 90, 40) + dong(53, 38, 22) + dong(53, 45, 17) + m('M18 52l116-3-8 50-101 1z', '#f7d876') + m('M66 68h22l1 13H65z', G.giay, 1.8) + dong(70, 75, 13)],
    mang: [G.lan, () => n('M44 40L80 66M116 38L80 66M80 66L46 94M80 66l36 27', M, 3) + o(80, 66, 17, G.xanh) + n('M64 63q16 6 32 0M80 49q-9 17 0 34M80 49q9 17 0 34', G.giay, 2) + m('M30 28l27-1 1 20-29 .5z', G.giay) + n('M37 53h13') + m('M108 25h16l1 27h-18z', G.cam) + n('M113 47h6', G.giay) + m('M32 84l28-1 4 18-36 1z', G.giay) + n('M36 96h20') + m('M106 84l22-1 1 19-24 .5z', G.vang) + n('M112 91h10M112 96h7')],
    web: [G.xanhn, () => m('M22 26q0-5 5-5l106-1q4 0 4 5l1 72q0 4-4 4l-109 1q-4 0-4-4z', G.giay) + m('M22 26q0-5 5-5l106-1q4 0 4 5v13H22z', G.xanh) + o(31, 30, 2.6, G.do, 1.5) + o(40, 30, 2.6, G.vang, 1.5) + m('M50 26l74-.500q3 3 0 8.500l-74 .5q-3-4 0-8.500z', G.giay, 1.6) + n('M56 30.500h28', '#8b94a3', 2.4) + m('M32 50l42-1 .5 28-43 .5z', G.camn, 1.8) + m('M36 73l12-14 8 8 5-5 10 11z', G.la, 1.6) + o(62, 56, 3, G.vang, 1.5) + dong(84, 54, 40) + dong(84, 63, 34) + dong(84, 72, 38) + dong(34, 88, 60) + m('M108 80l1 23 6-6 6 9 5-3-6-9 9-1z', M, 1)],
    khoa: [G.camn, () => n('M58 60V42q1-19 22-19t22 19v18', '#39465a', 9) + n('M58 60V42q1-19 22-19t22 19v18', G.xam, 4.6) + m('M46 58l68-2q4 0 4 4l1 40q0 4-4 4l-70 1q-4 0-4-4l1-39q0-4 4-4z', G.vang) + o(80, 76, 6, '#39465a', 1) + m('M77 79h6l2 13H75z', '#39465a', 1) + xoay(o(126, 38, 8, G.giay) + o(126, 38, 2.6, G.camn, 1.6) + m('M124 46h4.500v20h6v5h-6v4h-4.500z', G.giay), 24, 126, 50)],
    timkiem: [G.lan, () => to(34, 22, 58, 78) + dong(42, 38, 32) + dong(42, 48, 40) + dong(42, 58, 26) + dong(42, 86, 34) + `<g transform="translate(92 66)">${n('M17 17l21 23', '#39465a', 10)}${n('M20 20l17 19', G.nau, 5)}${o(0, 0, 23, G.giay, 5.5)}${n('M-10-7q4-7 12-6', G.xanh, 3)}${n('M-6 5l5 5 10-12', G.la, 4)}</g>`],
    vanban: [G.xanhn, () => xoay(to(56, 18, 60, 80, G.camn), 6, 86, 60) + to(40, 20, 62, 82) + m('M48 34l3-1 30 .5v7l-33 .5z', G.xanh, 1.6) + dong(49, 53, 42) + dong(49, 62, 45) + dong(49, 71, 38) + dong(49, 80, 44) + dong(49, 89, 22) + but(84, 92, -38)],
    chieu: [G.camn, () => m('M28 22l104-1 1 7-106 .5z', '#39465a') + m('M34 29l92-.500 1 50-94 1z', G.giay) + n('M80 80v10M62 104l18-15 18 15', M, 3) + m('M46 68V54h9v14zM60 68V44h9v24zM74 68V50h9v18z', G.xanh, 1.8) + o(105, 52, 13, G.vang) + m('M105 52V39q12 1 13 13z', G.do, 1.8) + n('M44 69h42') + but(128, 100, -120, G.la)],
    bangtinh: [G.lan, () => m('M28 22l100-1 2 80-103 1z', G.giay) + m('M28 22l100-1 .500 15-101 .5z', G.la) + m('M27.500 36.500h18l-.500 65-17.500.2z', G.camn, 1.8) + n('M46 22v79M74 22v79M101 21v80M28 52h101M28 68h101M28 85h102', M, 1.6) + m('M75 53h25.500v14.500H75z', G.vang, 2.6) + n('M52 60h14M52 76h12M107 60h14M107 76h11M81 76h12M52 93h14', '#6d7788', 2.6) + n('M81 60h13', M, 2.8) + n('M34 60h5M34 76h5M34 93h5')],
    bieudo: [G.xanhn, () => n('M34 20v78h96', M, 3) + m('M44 97V72h14v25zM66 97V54h14v43zM88 97V63h14v34zM110 97V38h14v59z', G.xanh) + m('M66 97V54h14v43z', G.cam) + m('M110 97V38h14v59z', G.la) + n('M46 60l25-20 23 9 25-24', G.do, 3.4) + o(46, 60, 3.6, G.giay) + o(71, 40, 3.6, G.giay) + o(94, 49, 3.6, G.giay) + o(119, 25, 3.6, G.giay)],
    thu: [G.camn, () => m('M26 42l86-2 2 54-89 1z', G.giay) + n('M27 43l43 31 42-32M26 94l32-30M113 93L83 64') + m('M98 22q26-4 34 6 6 14-6 20l-12 3-9 9 1-10q-17-3-17-14 1-11 9-14z', G.xanh) + n('M102 33h20M102 41h13', G.giay, 3) + o(112, 92, 10, G.do) + n('M112 86v7M112 97v.2', G.giay, 3)],
    nhom: [G.lan, () => m('M22 92q-1-24 17-25 18 0 18 24z', G.xanh) + o(39, 52, 13, '#f2c9a4') + m('M25 51q-1-15 15-15 15 1 13 14-7 0-11-6-5 7-17 7z', '#3f3440') + m('M103 92q-1-24 18-25 17 1 17 24z', G.cam) + o(121, 52, 13, '#e8b78f') + m('M107 58q-4-24 15-22 17 1 13 21-1-8-6-11-9 4-18 2-4 4-4 10z', '#5b3b2c') + mat(39, 54) + mat(121, 54) + m('M58 82l44-2 2 21-47 1z', G.giay) + dong(65, 90, 28) + dong(65, 96, 18) + m('M67 32l12-10q3-3 6 0l10 9q3 3 0 6l-10 11q-3 2-6 0L67 38q-3-3 0-6z', G.vang) + n('M75 35l5 5 9-10', M, 3)],
    banquyen: [G.camn, () => m('M34 24l78-1 1 58-80 1z', G.giay) + m('M41 31l64-.500.500 43-65 .5z', G.xanhn, 1.8) + m('M42 74l18-22 13 13 9-9 22 17.500z', G.la, 1.8) + o(92, 42, 6, G.vang, 1.8) + o(112, 82, 20, G.do) + n('M119 75q-8-8-15 0-5 8 1 14 8 5 14-1', G.giay, 4) + but(36, 104, -14)],
    suckhoe: [G.lan, () => manhinh(20, 26, 50, 38, G.xanhn) + m('M14 79h86l1 6H13z', G.nau) + n('M22 85v19M92 85v19', M, 3) + o(112, 38, 12, '#f2c9a4') + m('M99 38q-1-15 13-15 14 1 12 13-9-1-12-5-4 6-13 7z', '#3f3440') + mat(109, 40) + m('M101 82q-2-30 12-31 15 2 14 31z', G.cam) + n('M104 60L84 74', '#f2c9a4', 6) + m('M97 82h34l1 7H96z', G.tim) + m('M130 46l6-1 2 42-7 1z', G.tim) + n('M113 89v11M101 105l12-6 13 6', M, 3)],
  };
  const NEN = 'M12 16Q40 5 82 9 128 4 148 20 157 48 151 76 154 104 134 113 92 118 52 114 18 117 9 98 3 70 8 44 6 26 12 16z';
  const memo = {};
  function svg(loai) {
    const k = TRANH[loai] ? loai : 'may';
    return memo[k] || (memo[k] = `<svg class="tranh-bai" viewBox="0 0 160 120" aria-hidden="true" focusable="false"><path d="${NEN}" fill="${TRANH[k][0]}"/>${TRANH[k][1]()}</svg>`);
  }
  const API = { svg, CO: Object.keys(TRANH) };
  global.EduTranhBai = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
