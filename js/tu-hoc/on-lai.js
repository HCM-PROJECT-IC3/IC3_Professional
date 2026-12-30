/* ============================================================
   js/tu-hoc/on-lai.js — lịch ôn lại của trang Tự học: học xong một bài thì mai hỏi lại, nhớ thì giãn dần 3, 7, 14, 30 ngày,
   quên thì mai hỏi lại. Hàm thuần, không đụng DOM hay bộ nhớ máy. Test: js/tu-hoc/__tests__/on-lai.test.js
   Lịch: { "lop-3-bai-5": { nac: bậc trong CACH, den: ngày cần ôn } }. Ngày = số ngày tính từ 1/1/1970 theo giờ của máy.
   ============================================================ */
(function (global) {
  'use strict';
  const CACH = [1, 3, 7, 14, 30], TOI_DA = 5;

  const ngay = (d) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);

  /** Ghi kết quả một bài (học xong hoặc ôn xong) → lịch mới, không sửa lịch cũ. Học lại sớm mà đúng thì giữ nguyên ngày hẹn. */
  function ghiKetQua(lich, ma, nho, homNay) {
    const cu = lich[ma];
    if (cu && nho && !denHan(cu, homNay)) return lich;
    const nac = cu && nho ? Math.min((cu.nac | 0) + 1, CACH.length - 1) : 0;
    return { ...lich, [ma]: { nac, den: homNay + CACH[nac] } };
  }

  /** Chưa có lịch (học từ trước khi có phần Ôn lại) hoặc hẹn xa quá 30 ngày (đồng hồ máy từng sai) đều coi là đến hạn. */
  const denHan = (x, homNay) => !x || !(x.den > homNay && x.den <= homNay + CACH[CACH.length - 1]);

  /** Các bài cần ôn của một lớp hôm nay, trễ nhất trước, nhiều nhất 5 bài. → [số bài] */
  function canOn(daHoc, lich, lop, homNay) {
    const dau = `lop-${lop}-bai-`, han = (so) => (lich[dau + so] || {}).den || 0;
    return Object.keys(daHoc).filter((k) => k.startsWith(dau) && denHan(lich[k], homNay)).map((k) => +k.slice(dau.length))
      .sort((a, b) => han(a) - han(b) || a - b).slice(0, TOI_DA);
  }

  /** Ít bài thì hỏi 2 câu mỗi bài cho đáng một lượt ôn. */
  const soCauMoiBai = (soBai) => (soBai < 3 ? 2 : 1);

  const API = { CACH, TOI_DA, ngay, ghiKetQua, canOn, soCauMoiBai };
  global.TuHocOnLai = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
