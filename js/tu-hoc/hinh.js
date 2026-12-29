/* js/tu-hoc/hinh.js — hình vẽ phẳng của 6 lớp ở trang Tự học Tin. Mỗi hình là thứ lớp đó học nhiều nhất. */
(function () {
  'use strict';
  const N = '#14263B', V = `stroke="${N}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
  const B = '#0B5CAD', S = '#9FD0F5', Y = '#FFD24A', C = '#D9622B', G = '#2F8F5B', T = '#fff';
  const khung = (s) => `<svg viewBox="0 0 360 200" aria-hidden="true">${s}</svg>`;
  window.TuHocHinh = {
    // Lớp 3: máy tính
    3: khung(`<rect x="84" y="14" width="164" height="112" rx="10" fill="${T}" ${V}/><rect x="99" y="29" width="134" height="82" fill="${S}"/><path d="M99 111l38-42 28 26 24-18 44 34z" fill="${G}"/><circle cx="206" cy="50" r="11" fill="${Y}"/><path d="M154 126h24v20h-24zM128 146h76" fill="${T}" ${V}/><rect x="70" y="160" width="192" height="28" rx="7" fill="${B}" ${V}/><path d="M86 174h160" stroke="#fff" stroke-width="7" stroke-dasharray="13 7"/><rect x="284" y="142" width="34" height="46" rx="17" fill="${C}" ${V}/><path d="M301 144v15" ${V}/>`),
    // Lớp 4: trang web có hình và chữ
    4: khung(`<rect x="56" y="16" width="248" height="168" rx="12" fill="${T}" ${V}/><path d="M56 54V28a12 12 0 0 1 12-12h224a12 12 0 0 1 12 12v26z" fill="${B}" ${V}/><rect x="118" y="27" width="168" height="16" rx="8" fill="${T}"/><circle cx="77" cy="35" r="6" fill="${Y}"/><circle cx="97" cy="35" r="6" fill="${T}"/><rect x="76" y="72" width="92" height="92" fill="${S}" ${V}/><path d="M78 162l28-40 22 24 14-14 24 30z" fill="${G}"/><circle cx="146" cy="94" r="10" fill="${Y}"/><path d="M190 82h92M190 108h92M190 134h92M190 160h52" ${V}/>`),
    // Lớp 5: mạng nối các máy
    5: khung(`<path d="M180 100L70 46M180 100L290 46M180 100L78 156M180 100L286 154" ${V}/><circle cx="180" cy="100" r="42" fill="${S}" ${V}/><path d="M138 100h84M180 58c-24 26-24 58 0 84M180 58c24 26 24 58 0 84" fill="none" ${V}/><rect x="28" y="20" width="80" height="50" rx="7" fill="${Y}" ${V}/><rect x="262" y="16" width="38" height="64" rx="8" fill="${C}" ${V}/><path d="M276 68h10" ${V}/><rect x="42" y="130" width="70" height="48" rx="7" fill="${G}" ${V}/><path d="M28 180h98" ${V}/><rect x="250" y="126" width="76" height="54" rx="7" fill="${B}" ${V}/>`),
    // Lớp 6: văn bản và cây bút
    6: khung(`<path d="M92 12h118l42 42v134H92z" fill="${T}" ${V}/><path d="M210 12v42h42z" fill="${S}" ${V}/><path d="M114 46h66" stroke="${B}" stroke-width="13"/><path d="M114 82h116M114 106h116M114 130h74M114 154h54" ${V}/><path d="M196 172l8-34 74-74 26 26-74 74z" fill="${Y}" ${V}/><path d="M262 80l26 26" ${V}/><path d="M196 172l8-34 26 26z" fill="${T}" ${V}/>`),
    // Lớp 7: bảng tính có cột
    7: khung(`<rect x="40" y="18" width="280" height="164" rx="8" fill="${T}" ${V}/><path d="M40 50V26a8 8 0 0 1 8-8h264a8 8 0 0 1 8 8v24z" fill="${G}" ${V}/><path d="M40 84h124M40 117h124M40 150h124M84 50v132M164 50v132" ${V}/><rect x="186" y="118" width="28" height="48" fill="${B}" ${V}/><rect x="226" y="92" width="28" height="74" fill="${Y}" ${V}/><rect x="266" y="68" width="28" height="98" fill="${C}" ${V}/><path d="M178 166h126" ${V}/>`),
    // Lớp 8: sơ đồ quy trình và khiên bảo vệ
    8: khung(`<path d="M94 48v22M94 126v20M144 98h30" ${V}/><rect x="42" y="12" width="104" height="36" rx="18" fill="${G}" ${V}/><path d="M94 70l50 28-50 28-50-28z" fill="${Y}" ${V}/><rect x="42" y="146" width="104" height="38" fill="${S}" ${V}/><path d="M244 24c22 16 44 20 66 20 0 66-20 106-66 134-46-28-66-68-66-134 22 0 44-4 66-20z" fill="${B}" ${V}/><path d="M214 100l22 24 40-46" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`),
  };
})();
